import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useMemo, useRef, useState } from 'react';
import {
  Image,
  LayoutChangeEvent,
  PanResponder,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import Svg, { Circle, G, Line, Polygon, Polyline, Text as SvgText } from 'react-native-svg';

import { FACTIONS } from '@/constants/Factions';
import { Layout } from '@/constants/Layout';
import { useThemeColor } from '@/hooks/useThemeColor';
import { GeoPoint, Territory } from '@/types/domain';
import {
  isPointInPolygon,
  projectToMercator,
  unprojectFromMercator,
} from '@/utils/geo';

interface TerritoryMapProps {
  territories: Territory[];
  center: { latitude: number; longitude: number };
  runnerLocation: { latitude: number; longitude: number };
  routePoints?: GeoPoint[];
  selectedTerritoryId?: string | null;
  targetTerritoryId?: string | null;
  currentUserId?: string | null;
  showGridOverlay?: boolean;
  height?: number;
  interactive?: boolean;
  onSelectTerritory?: (territory: Territory) => void;
  onRecenter?: () => void;
}

export function TerritoryMap({
  territories,
  center,
  runnerLocation,
  routePoints = [],
  selectedTerritoryId,
  targetTerritoryId,
  currentUserId,
  showGridOverlay = true,
  height = 360,
  interactive = true,
  onSelectTerritory,
  onRecenter,
}: TerritoryMapProps) {
  const [size, setSize] = useState({ width: 340, height });
  const [zoom, setZoom] = useState(14.6);
  const [viewCenter, setViewCenter] = useState(center);
  const [showTiles, setShowTiles] = useState(true);

  const bgSurface = useThemeColor({}, 'surface');
  const cardBg = useThemeColor({}, 'card');
  const borderColor = useThemeColor({}, 'border');
  const textColor = useThemeColor({}, 'text');
  const primaryColor = useThemeColor({}, 'primary');

  // Keep view synced when parent explicitly changes center significantly (e.g. GPS recenter or grid regenerate)
  const lastPropCenter = useRef(center);
  if (
    Math.abs(lastPropCenter.current.latitude - center.latitude) > 0.002 ||
    Math.abs(lastPropCenter.current.longitude - center.longitude) > 0.002
  ) {
    lastPropCenter.current = center;
    setViewCenter(center);
  }

  const dragOriginRef = useRef(viewCenter);
  const viewCenterRef = useRef(viewCenter);
  viewCenterRef.current = viewCenter;
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => interactive,
        onMoveShouldSetPanResponder: (_, g) =>
          interactive && (Math.abs(g.dx) > 4 || Math.abs(g.dy) > 4),
        onPanResponderGrant: () => {
          dragOriginRef.current = viewCenterRef.current;
        },
        onPanResponderMove: (_, g) => {
          if (!interactive) return;
          const originWorld = projectToMercator(
            dragOriginRef.current.latitude,
            dragOriginRef.current.longitude,
            zoomRef.current
          );
          const nextCenter = unprojectFromMercator(
            originWorld.x - g.dx,
            originWorld.y - g.dy,
            zoomRef.current
          );
          setViewCenter(nextCenter);
        },
        onPanResponderRelease: (evt, g) => {
          if (!interactive) return;
          // Treat short taps as map territory selection
          if (Math.abs(g.dx) < 6 && Math.abs(g.dy) < 6 && onSelectTerritory) {
            const { locationX, locationY } = evt.nativeEvent;
            const centerWorld = projectToMercator(
              viewCenterRef.current.latitude,
              viewCenterRef.current.longitude,
              zoomRef.current
            );
            const tapWorldX = centerWorld.x + (locationX - size.width / 2);
            const tapWorldY = centerWorld.y + (locationY - size.height / 2);
            const tapCoord = unprojectFromMercator(tapWorldX, tapWorldY, zoomRef.current);
            const hit = territories.find((t) => isPointInPolygon(tapCoord, t.polygon));
            if (hit) onSelectTerritory(hit);
          }
        },
      }),
    [interactive, onSelectTerritory, size.height, size.width, territories]
  );

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height: h } = e.nativeEvent.layout;
    if (width > 0 && h > 0) setSize({ width, height: h });
  };

  const centerWorld = useMemo(
    () => projectToMercator(viewCenter.latitude, viewCenter.longitude, zoom),
    [viewCenter.latitude, viewCenter.longitude, zoom]
  );

  const toScreen = (lat: number, lon: number) => {
    const pt = projectToMercator(lat, lon, zoom);
    return {
      x: size.width / 2 + (pt.x - centerWorld.x),
      y: size.height / 2 + (pt.y - centerWorld.y),
    };
  };

  // Compute OpenStreetMap slippy tile grid for visual street context
  const tileZoom = Math.max(12, Math.min(17, Math.round(zoom)));
  const tileScaleFactor = Math.pow(2, zoom - tileZoom);
  const osmTiles = useMemo(() => {
    if (!showTiles) return [];
    const tileCenter = projectToMercator(viewCenter.latitude, viewCenter.longitude, tileZoom);
    const tilePx = 256 * tileScaleFactor;
    const centerTileX = Math.floor(tileCenter.x / 256);
    const centerTileY = Math.floor(tileCenter.y / 256);
    const cols = Math.ceil(size.width / tilePx / 2) + 1;
    const rows = Math.ceil(size.height / tilePx / 2) + 1;
    const maxTile = Math.pow(2, tileZoom);

    const list: Array<{ key: string; url: string; left: number; top: number; size: number }> = [];
    for (let dx = -cols; dx <= cols; dx++) {
      for (let dy = -rows; dy <= rows; dy++) {
        const tx = (((centerTileX + dx) % maxTile) + maxTile) % maxTile;
        const ty = centerTileY + dy;
        if (ty < 0 || ty >= maxTile) continue;
        const left =
          size.width / 2 + ((centerTileX + dx) * 256 - tileCenter.x) * tileScaleFactor;
        const top =
          size.height / 2 + ((centerTileY + dy) * 256 - tileCenter.y) * tileScaleFactor;
        list.push({
          key: `${tileZoom}_${tx}_${ty}`,
          url: `https://tile.openstreetmap.org/${tileZoom}/${tx}/${ty}.png`,
          left,
          top,
          size: tilePx + 1,
        });
      }
    }
    return list;
  }, [showTiles, size.height, size.width, tileScaleFactor, tileZoom, viewCenter.latitude, viewCenter.longitude]);

  const runnerScreen = toScreen(runnerLocation.latitude, runnerLocation.longitude);

  const polylineStr = useMemo(() => {
    if (routePoints.length < 2) return '';
    return routePoints
      .map((p) => {
        const s = toScreen(p.latitude, p.longitude);
        return `${s.x.toFixed(1)},${s.y.toFixed(1)}`;
      })
      .join(' ');
  }, [routePoints, centerWorld, size.width, size.height, zoom]);

  const handleRecenter = () => {
    setViewCenter(runnerLocation);
    onRecenter?.();
  };

  return (
    <View
      style={[
        styles.wrapper,
        { height, backgroundColor: bgSurface, borderColor },
      ]}
      onLayout={onLayout}
      {...panResponder.panHandlers}>
      {/* OSM Base Street Tiles (gracefully layered beneath vector overlay) */}
      {showTiles &&
        osmTiles.map((tile) => (
          <Image
            key={tile.key}
            source={{ uri: tile.url }}
            style={{
              position: 'absolute',
              left: tile.left,
              top: tile.top,
              width: tile.size,
              height: tile.size,
              opacity: 0.72,
            }}
          />
        ))}

      {/* SVG Tactical Grid + Territories + GPS Route + Runner Puck */}
      <Svg width={size.width} height={size.height} style={StyleSheet.absoluteFill}>
        {/* Optional subtle cartographic tactical grid */}
        {showGridOverlay && (
          <G opacity={showTiles ? 0.16 : 0.35}>
            {[0.2, 0.4, 0.6, 0.8].map((r) => (
              <React.Fragment key={r}>
                <Line
                  x1={0}
                  y1={size.height * r}
                  x2={size.width}
                  y2={size.height * r}
                  stroke="#64748B"
                  strokeWidth={1}
                  strokeDasharray="4,6"
                />
                <Line
                  x1={size.width * r}
                  y1={0}
                  x2={size.width * r}
                  y2={size.height}
                  stroke="#64748B"
                  strokeWidth={1}
                  strokeDasharray="4,6"
                />
              </React.Fragment>
            ))}
          </G>
        )}

        {/* Territory Hexagons */}
        {territories.map((territory) => {
          const pts = territory.polygon
            .map((v) => {
              const s = toScreen(v.latitude, v.longitude);
              return `${s.x.toFixed(1)},${s.y.toFixed(1)}`;
            })
            .join(' ');

          const cScreen = toScreen(territory.center.latitude, territory.center.longitude);
          const faction = territory.ownerFaction ? FACTIONS[territory.ownerFaction] : null;
          const isMine = currentUserId && territory.ownerId === currentUserId;
          const isSelected = selectedTerritoryId === territory.id;
          const isTarget = targetTerritoryId === territory.id;

          const fill = faction ? faction.lightColor : 'rgba(100, 116, 139, 0.20)';
          const stroke = isSelected
            ? '#FACC15'
            : isTarget
              ? '#F97316'
              : faction
                ? faction.color
                : '#64748B';

          return (
            <G key={territory.id}>
              <Polygon
                points={pts}
                fill={fill}
                stroke={stroke}
                strokeWidth={isSelected || isTarget ? 3 : isMine ? 2.2 : 1.5}
              />
              {/* Territory Strength & Tier Pill */}
              <Circle
                cx={cScreen.x}
                cy={cScreen.y - 6}
                r={12}
                fill={faction ? faction.color : '#475569'}
                opacity={0.92}
              />
              <SvgText
                x={cScreen.x}
                y={cScreen.y - 2}
                fill="#FFFFFF"
                fontSize={10}
                fontWeight="700"
                textAnchor="middle">
                {territory.ownerId ? `${territory.strength}` : 'OPEN'}
              </SvgText>
              <SvgText
                x={cScreen.x}
                y={cScreen.y + 18}
                fill="#0F172A"
                stroke="#FFFFFF"
                strokeWidth={2.5}
                fontSize={9.5}
                fontWeight="700"
                textAnchor="middle">
                {territory.name}
              </SvgText>
              <SvgText
                x={cScreen.x}
                y={cScreen.y + 18}
                fill="#0F172A"
                fontSize={9.5}
                fontWeight="700"
                textAnchor="middle">
                {territory.name}
              </SvgText>
            </G>
          );
        })}

        {/* Active or Recorded GPS Polyline */}
        {polylineStr.length > 0 && (
          <>
            <Polyline
              points={polylineStr}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth={6}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.85}
            />
            <Polyline
              points={polylineStr}
              fill="none"
              stroke={primaryColor}
              strokeWidth={3.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}

        {/* Runner Live Position Marker */}
        <Circle
          cx={runnerScreen.x}
          cy={runnerScreen.y}
          r={14}
          fill={primaryColor}
          opacity={0.22}
        />
        <Circle
          cx={runnerScreen.x}
          cy={runnerScreen.y}
          r={7}
          fill={primaryColor}
          stroke="#FFFFFF"
          strokeWidth={2.5}
        />
      </Svg>

      {/* Map Floating Controls */}
      {interactive && (
        <View style={styles.controlsCol}>
          <Pressable
            onPress={() => setZoom((z) => Math.min(17.5, z + 0.6))}
            style={[styles.ctrlBtn, { backgroundColor: cardBg, borderColor }]}>
            <Ionicons name="add" size={18} color={textColor} />
          </Pressable>
          <Pressable
            onPress={() => setZoom((z) => Math.max(12.5, z - 0.6))}
            style={[styles.ctrlBtn, { backgroundColor: cardBg, borderColor }]}>
            <Ionicons name="remove" size={18} color={textColor} />
          </Pressable>
          <Pressable
            onPress={handleRecenter}
            style={[styles.ctrlBtn, { backgroundColor: cardBg, borderColor }]}>
            <Ionicons name="locate" size={18} color={primaryColor} />
          </Pressable>
          <Pressable
            onPress={() => setShowTiles((v) => !v)}
            style={[styles.ctrlBtn, { backgroundColor: cardBg, borderColor }]}>
            <Ionicons name={showTiles ? 'layers' : 'layers-outline'} size={17} color={textColor} />
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    borderRadius: Layout.radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  controlsCol: {
    position: 'absolute',
    right: 10,
    top: 10,
    gap: 6,
  },
  ctrlBtn: {
    width: 34,
    height: 34,
    borderRadius: Layout.radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
});
