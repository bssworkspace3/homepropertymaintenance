import React from 'react';
import { View, ScrollView, useWindowDimensions } from 'react-native';
import { Colors } from '../../constants';

interface TwoColumnLayoutProps {
  leftContent: React.ReactNode;
  rightContent: React.ReactNode;
}

export default function TwoColumnLayout({ leftContent, rightContent }: TwoColumnLayoutProps) {
  const { width } = useWindowDimensions();
  const isWeb = width >= 768;
  const isDesktop = width >= 1024;
  const sidebarWidth = isDesktop ? 300 : 260;

  if (!isWeb) {
    return (
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {leftContent}
        {rightContent}
      </ScrollView>
    );
  }

  return (
    <View style={{ flex: 1, flexDirection: 'row' }}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingRight: 8 }}
          showsVerticalScrollIndicator
        >
          {leftContent}
        </ScrollView>
      </View>
      <View style={{ width: 1, backgroundColor: Colors.border }} />
      <View style={{ width: sidebarWidth, flexShrink: 0 }}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16 }}
          showsVerticalScrollIndicator
        >
          {rightContent}
        </ScrollView>
      </View>
    </View>
  );
}
