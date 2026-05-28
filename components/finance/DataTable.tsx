import { ScrollView, View, Text, StyleSheet } from 'react-native';
import { Colors } from '../../constants';

type Column = {
  key: string;
  label: string;
  flex: number;
};

type Props = {
  columns: Column[];
  rows: Record<string, unknown>[];
  footer?: { label: string; value: string };
};

export function DataTable({ columns, rows, footer }: Props) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll}>
      <View style={styles.tableWrapper}>
        {/* Header row */}
        <View style={styles.headerRow}>
          {columns.map((col) => (
            <Text
              key={col.key}
              style={[styles.headerCell, { flex: col.flex }]}
              numberOfLines={1}
            >
              {col.label}
            </Text>
          ))}
        </View>

        {/* Data rows */}
        {rows.map((row, index) => (
          <View
            key={index}
            style={[styles.dataRow, index % 2 === 0 ? styles.rowEven : styles.rowOdd]}
          >
            {columns.map((col) => (
              <Text
                key={col.key}
                style={[styles.dataCell, { flex: col.flex }]}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {row[col.key] != null ? String(row[col.key]) : '—'}
              </Text>
            ))}
          </View>
        ))}

        {/* Footer row */}
        {footer && (
          <View style={styles.footerRow}>
            <Text style={styles.footerLabel} numberOfLines={1}>
              {footer.label}
            </Text>
            <Text style={styles.footerValue} numberOfLines={1}>
              {footer.value}
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 0,
  },
  tableWrapper: {
    minWidth: '100%',
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  headerRow: {
    flexDirection: 'row',
    backgroundColor: Colors.background,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerCell: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingRight: 8,
  },
  dataRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  rowEven: {
    backgroundColor: Colors.card,
  },
  rowOdd: {
    backgroundColor: Colors.rowAlt,
  },
  dataCell: {
    fontSize: 14,
    color: Colors.textPrimary,
    paddingRight: 8,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 11,
    backgroundColor: Colors.primaryLight,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  footerLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primary,
    flex: 1,
  },
  footerValue: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primary,
  },
});

export default DataTable;
