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
import { ThemedText } from '@/components/ThemedText';
import { useThemeColor } from '@/hooks/useThemeColor';
import type { GeoPoint, Territory } from '@/types/domain';
import {
  isPointInPolygon,
  projectToMercator,
  unprojectFromMercator,
} from '@/utils/geo';

export type MapLayerStyle = 'streets' | 'satellite' | 'dark';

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

const LAYER_LABELS: Record<MapLayerStyle, string> = {
  streets: 'Streets',
  satellite: 'Satellite',
  dark: 'Dark',
};

function getTileUrl(style: MapLayerStyle, z: number, x: number, y: number): string {
  switch (style) {
    case 'satellite':
      return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;
    case 'dark':
      return `https://basemaps.cartocdn.com/dark_all/${z}/${x}/${y}@2x.png`;
    case 'streets':
    default:
      return `https://basemaps.cartocdn.com/rastertiles/voyager/${z}/${x}/${y}@2x.png`;
  }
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
  height = 380,
  interactive = true,
  onSelectTerritory,
  onRecenter,
}: TerritoryMapProps) {
  const [size, setSize] = useState({ width: 340, height });
  const [zoom, setZoom] = useState(14.8);
  const [viewCenter, setViewCenter] = useState(center);
  const [layerStyle, setLayerStyle] = useState<MapLayerStyle>('streets');
  const [expanded, setExpanded] = useState(false);

  const bgSurface = useThemeColor({}, 'surface');
  const cardBg = useThemeColor({}, 'card');
  const borderColor = useThemeColor({}, 'border');
  const textColor = useThemeColor({}, 'text');
  const primaryColor = useThemeColor({}, 'primary');

  const activeHeight = expanded ? Math.max(height, 520) : height;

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

  // Slippy map tiles (Carto Voyager / Esri Satellite / Carto Dark)
  const tileZoom = Math.max(12, Math.min(18, Math.round(zoom)));
  const tileScaleFactor = Math.pow(2, zoom - tileZoom);
  const mapTiles = useMemo(() => {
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
          key: `${layerStyle}_${tileZoom}_${tx}_${ty}`,
          url: getTileUrl(layerStyle, tileZoom, tx, ty),
          left,
          top,
          size: tilePx + 1,
        });
      }
    }
    return list;
  }, [layerStyle, size.height, size.width, tileScaleFactor, tileZoom, viewCenter.latitude, viewCenter.longitude]);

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

  const labelFill = layerStyle === 'streets' ? '#0F172A' : '#F8FAFC';
  const labelStroke = layerStyle === 'streets' ? '#FFFFFF' : '#020617';

  return (
    <View
      style={[
        styles.wrapper,
        {
          height: activeHeight,
          backgroundColor: layerStyle === 'dark' ? '#0B0F19' : bgSurface,
          borderColor,
        },
      ]}
      onLayout={onLayout}
      {...panResponder.panHandlers}>
      {/* Live Street / Satellite / Dark Map Tiles */}
      {mapTiles.map((tile) => (
        <Image
          key={tile.key}
          source={{
            uri: tile.url,
            headers: { 'User-Agent': 'TERRAQ-RunConquer/1.0' },
          }}
          style={{
            position: 'absolute',
            left: tile.left,
            top: tile.top,
            width: tile.size,
            height: tile.size,
          }}
        />
      ))}

      {/* SVG Tactical Grid + Territory Hexes + GPS Polyline + Runner Puck */}
      <Svg width={size.width} height={size.height} style={StyleSheet.absoluteFill}>
        {showGridOverlay && (
          <G opacity={0.14}>
            {[0.25, 0.5, 0.75].map((r) => (
              <React.Fragment key={r}>
                <Line
                  x1={0}
                  y1={size.height * r}
                  x2={size.width}
                  y2={size.height * r}
                  stroke="#475569"
                  strokeWidth={1}
                  strokeDasharray="4,6"
                />
                <Line
                  x1={size.width * r}
                  y1={0}
                  x2={size.width * r}
                  y2={size.height}
                  stroke="#475569"
                  strokeWidth={1}
                  strokeDasharray="4,6"
                />
              </React.Fragment>
            ))}
          </G>
        )}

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

          const fill = faction ? faction.lightColor : 'rgba(100, 116, 139, 0.22)';
          const stroke = isSelected
            ? '#FACC15'
            : isTarget
              ? '#F97316'
              : faction
                ? faction.color
                : '#475569';

          return (
            <G key={territory.id}>
              <Polygon
                points={pts}
                fill={fill}
                stroke={stroke}
                strokeWidth={isSelected || isTarget ? 3 : isMine ? 2.4 : 1.7}
              />
              <Circle
                cx={cScreen.x}
                cy={cScreen.y - 6}
                r={12}
                fill={faction ? faction.color : '#475569'}
                opacity={0.94}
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
                fill={labelFill}
                stroke={labelStroke}
                strokeWidth={2.8}
                fontSize={9.5}
                fontWeight="700"
                textAnchor="middle">
                {territory.name}
              </SvgText>
              <SvgText
                x={cScreen.x}
                y={cScreen.y + 18}
                fill={labelFill}
                fontSize={9.5}
                fontWeight="700"
                textAnchor="middle">
                {territory.name}
              </SvgText>
            </G>
          );
        })}

        {polylineStr.length > 0 && (
          <>
            <Polyline
              points={polylineStr}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth={6}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.9}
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

        <Circle
          cx={runnerScreen.x}
          cy={runnerScreen.y}
          r={15}
          fill="#2563EB"
          opacity={0.25}
        />
        <Circle
          cx={runnerScreen.x}
          cy={runnerScreen.y}
          r={7.5}
          fill="#2563EB"
          stroke="#FFFFFF"
          strokeWidth={2.5}
        />
      </Svg>

      {/* Top-Left Map Layer Switcher (Streets / Satellite / Dark) */}
      {interactive && (
        <View style={[styles.layerBar, { backgroundColor: cardBg, borderColor }]}>
          {(['streets', 'satellite', 'dark'] as MapLayerStyle[]).map((styleKey) => {
            const active = layerStyle === styleKey;
            return (
              <Pressable
                key={styleKey}
                onPress={() => setLayerStyle(styleKey)}
                style={[
                  styles.layerBtn,
                  active && { backgroundColor: primaryColor },
                ]}>
                <ThemedText
                  type="caption"
                  style={{
                    color: active ? '#FFFFFF' : textColor,
                    fontWeight: active ? '700' : '500',
                    fontSize: 11,
                  }}>
                  {LAYER_LABELS[styleKey]}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
      )}

      {/* Right Floating Map Controls */}
      {interactive && (
        <View style={styles.controlsCol}>
          <Pressable
            onPress={() => setZoom((z) => Math.min(17.8, z + 0.6))}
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
            <Ionicons name="locate" size={18} color="#2563EB" />
          </Pressable>
          <Pressable
            onPress={() => setExpanded((v) => !v)}
            style={[styles.ctrlBtn, { backgroundColor: cardBg, borderColor }]}>
            <Ionicons
              name={expanded ? 'contract-outline' : 'expand-outline'}
              size={17}
              color={textColor}
            />
          </Pressable>
        </View>
      )}

      {/* Bottom-Left Map Attribution Pill */}
      <View style={styles.attributionPill}>
        <ThemedText style={styles.attributionText}>
          {layerStyle === 'satellite' ? 'Esri World Imagery' : '© OpenStreetMap • CARTO'}
        </ThemedText>
      </View>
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
  layerBar: {
    position: 'absolute',
    left: 10,
    top: 10,
    flexDirection: 'row',
    borderRadius: Layout.radius.full,
    borderWidth: 1,
    padding: 3,
    gap: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.16,
    shadowRadius: 3,
    elevation: 3,
  },
  layerBtn: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Layout.radius.full,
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
  attributionPill: {
    position: 'absolute',
    left: 8,
    bottom: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.68)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  attributionText: {
    color: '#F8FAFC',
    fontSize: 9,
    fontWeight: '600',
  },
});
