import React, { useRef, useState } from 'react';
import {
  View, Text, TouchableOpacity, Animated, PanResponder, useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants';

interface CardRowProps {
  accentColor: string;
  icon: React.ReactNode;
  name: string;
  subtitle?: string;
  primaryValue?: string;
  badges?: React.ReactNode;
  notePreview?: string;
  barPercent?: number;
  barLabel?: string;
  expandedContent?: React.ReactNode;
  isOpen: boolean;
  onToggle: () => void;
  onDelete: () => void;
}

const DELETE_BTN_WIDTH = 72;
const SWIPE_THRESHOLD = 48;

export default function CardRow({
  accentColor,
  icon,
  name,
  subtitle,
  primaryValue,
  badges,
  notePreview,
  barPercent,
  barLabel,
  expandedContent,
  isOpen,
  onToggle,
  onDelete,
}: CardRowProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const translateX = useRef(new Animated.Value(0)).current;
  const [swipeOpen, setSwipeOpen] = useState(false);
  const swipeOpenRef = useRef(false);

  const closeSwipe = (cb?: () => void) => {
    Animated.spring(translateX, { toValue: 0, useNativeDriver: true }).start(() => {
      swipeOpenRef.current = false;
      setSwipeOpen(false);
      cb?.();
    });
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onStartShouldSetPanResponderCapture: () => false,
      onMoveShouldSetPanResponder: (_, gs) =>
        Math.abs(gs.dx) > 10 && Math.abs(gs.dx) > Math.abs(gs.dy) * 1.5,
      onMoveShouldSetPanResponderCapture: (_, gs) =>
        Math.abs(gs.dx) > 10 && Math.abs(gs.dx) > Math.abs(gs.dy) * 1.5,
      onPanResponderMove: (_, gs) => {
        if (swipeOpenRef.current) {
          translateX.setValue(Math.min(0, -DELETE_BTN_WIDTH + Math.max(0, gs.dx)));
        } else if (gs.dx < 0) {
          translateX.setValue(Math.max(gs.dx, -DELETE_BTN_WIDTH));
        }
      },
      onPanResponderRelease: (_, gs) => {
        if (swipeOpenRef.current) {
          if (gs.dx > SWIPE_THRESHOLD) {
            closeSwipe();
          } else {
            Animated.spring(translateX, { toValue: -DELETE_BTN_WIDTH, useNativeDriver: true }).start();
          }
        } else {
          if (gs.dx < -SWIPE_THRESHOLD) {
            Animated.spring(translateX, { toValue: -DELETE_BTN_WIDTH, useNativeDriver: true }).start();
            swipeOpenRef.current = true;
            setSwipeOpen(true);
          } else {
            Animated.spring(translateX, { toValue: 0, useNativeDriver: true }).start();
          }
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(translateX, { toValue: 0, useNativeDriver: true }).start(() => {
          swipeOpenRef.current = false;
          setSwipeOpen(false);
        });
      },
    })
  ).current;

  const rowBg = isOpen ? Colors.successBg : Colors.card;

  const RowInner = (
    <View style={{ flexDirection: 'row', alignItems: 'stretch', backgroundColor: rowBg, minHeight: 54 }}>
      {/* Left accent bar */}
      <View style={{ width: 4, backgroundColor: accentColor }} />

      {/* Tappable area: icon + body */}
      <TouchableOpacity
        onPress={() => { if (swipeOpen) closeSwipe(); else onToggle(); }}
        activeOpacity={0.85}
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingVertical: 10 }}
      >
        {/* Icon */}
        <View style={{ paddingHorizontal: 10 }}>{icon}</View>

        {/* Body */}
        <View style={{ flex: 1 }}>
          {/* Name + primaryValue */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text
              style={{ flex: 1, fontSize: 13, fontWeight: '600', color: Colors.textPrimary }}
              numberOfLines={1}
            >
              {name}
            </Text>
            {primaryValue != null ? (
              <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.textPrimary }}>
                {primaryValue}
              </Text>
            ) : null}
          </View>

          {/* Subtitle */}
          {subtitle ? (
            <Text
              style={{ fontSize: 10, color: Colors.textSecondary, marginTop: 2 }}
              numberOfLines={1}
            >
              {subtitle}
            </Text>
          ) : null}

          {/* Meta row: badges + note preview */}
          {(badges || notePreview) ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4, flexWrap: 'wrap' }}>
              {badges}
              {notePreview ? (
                <Text
                  style={{ fontSize: 10, color: Colors.textMuted, fontStyle: 'italic', flex: 1 }}
                  numberOfLines={1}
                >
                  {notePreview}
                </Text>
              ) : null}
            </View>
          ) : null}

          {/* Health bar row */}
          {barPercent != null ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 5 }}>
              {barLabel ? (
                <Text style={{ fontSize: 9, color: Colors.textMuted, fontWeight: '700', minWidth: 32 }}>
                  {barLabel}
                </Text>
              ) : null}
              <View
                style={{
                  flex: 1, height: 4, backgroundColor: Colors.border,
                  borderRadius: 2, overflow: 'hidden',
                }}
              >
                <View
                  style={{
                    height: 4,
                    width: `${Math.max(0, Math.min(100, barPercent))}%`,
                    backgroundColor: accentColor,
                    borderRadius: 2,
                  }}
                />
              </View>
            </View>
          ) : null}
        </View>
      </TouchableOpacity>

      {/* Action buttons — NOT nested inside the tappable area */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, paddingRight: 10 }}>
        {!isMobile ? (
          <TouchableOpacity
            onPress={onDelete}
            style={{ padding: 5, opacity: 0.45 }}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <Ionicons name="trash-outline" size={14} color={Colors.danger} />
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity
          onPress={onToggle}
          style={{ padding: 5 }}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        >
          <Ionicons
            name={isOpen ? 'chevron-up' : 'chevron-down'}
            size={14}
            color={isOpen ? Colors.success : Colors.textMuted}
          />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={{ borderTopWidth: 1, borderTopColor: Colors.border, overflow: 'hidden' }}>
      {isMobile ? (
        <View>
          {/* Delete button revealed behind the row */}
          <View
            style={{
              position: 'absolute', right: 0, top: 0, bottom: 0,
              width: DELETE_BTN_WIDTH, backgroundColor: Colors.danger,
              alignItems: 'center', justifyContent: 'center',
            }}
          >
            <TouchableOpacity
              onPress={() => closeSwipe(onDelete)}
              style={{ flex: 1, width: '100%', alignItems: 'center', justifyContent: 'center' }}
            >
              <Ionicons name="trash" size={18} color={Colors.white} />
              <Text style={{ fontSize: 10, color: Colors.white, fontWeight: '700', marginTop: 3 }}>
                Delete
              </Text>
            </TouchableOpacity>
          </View>
          <Animated.View
            style={{ transform: [{ translateX }] }}
            {...panResponder.panHandlers}
          >
            {RowInner}
          </Animated.View>
        </View>
      ) : RowInner}

      {/* Expanded content region */}
      {isOpen && expandedContent != null ? (
        <View
          style={{
            backgroundColor: Colors.background,
            borderTopWidth: 1,
            borderTopColor: Colors.border,
          }}
        >
          {expandedContent}
        </View>
      ) : null}
    </View>
  );
}
