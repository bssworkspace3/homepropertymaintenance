import { useState } from 'react';
import {
  View, Text, TouchableOpacity, Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';
import { useApplianceStore } from '../../stores';
import { Subcategory, Appliance, ApplianceTask } from '../../stores/applianceStore';

type Props = {
  subcategory: Subcategory;
  appliances: Appliance[];
  tasks: ApplianceTask[];
  onAddAppliance: (subcategoryId: string) => void;
  onDeleteSubcategory: (id: string, name: string) => void;
};

export default function SubcategoryRow({
  subcategory,
  appliances,
  tasks,
  onAddAppliance,
  onDeleteSubcategory,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const { deleteAppliance, updateApplianceTaskStatus } = useApplianceStore();

  const subTasks = tasks.filter(t =>
    appliances.some(a => a.id === (t as any).appliance_id)
  );

  const overdueTasks = subTasks.filter(t => t.status === 'overdue');
  const dueSoonTasks = subTasks.filter(t => t.status === 'pending' &&
    (t as any).next_due_date &&
    new Date((t as any).next_due_date) <= new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  );

  const getStatusBadge = () => {
    if (overdueTasks.length > 0) return { label: 'Overdue', color: Colors.danger, bg: '#FEF2F2' };
    if (dueSoonTasks.length > 0) return { label: 'Due Soon', color: Colors.warning, bg: '#FFFBEB' };
    if (subTasks.length > 0) return { label: 'All done', color: Colors.success, bg: '#F0FDF4' };
    return null;
  };

  const badge = getStatusBadge();

  const handleDeleteAppliance = (applianceId: string, name: string) => {
    Alert.alert('Delete Appliance', `Remove ${name}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteAppliance(applianceId) },
    ]);
  };

  const getDaysUntil = (dateStr?: string) => {
    if (!dateStr) return null;
    return Math.ceil((new Date(dateStr).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  };

  return (
    <View style={{
      borderWidth: 1,
      borderColor: overdueTasks.length > 0 ? Colors.danger :
                   dueSoonTasks.length > 0 ? Colors.warning : Colors.border,
      borderRadius: 10,
      marginBottom: 8,
      overflow: 'hidden',
      backgroundColor: Colors.card,
    }}>

      {/* Sub-category Header Row */}
      <TouchableOpacity
        onPress={() => setExpanded(!expanded)}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          padding: 12,
          gap: 8,
          backgroundColor: overdueTasks.length > 0 ? '#FFF5F5' :
                           dueSoonTasks.length > 0 ? '#FFFDF0' : Colors.card,
        }}>

        {/* Expand arrow */}
        <Ionicons
          name={expanded ? 'chevron-down' : 'chevron-forward'}
          size={16}
          color={Colors.textSecondary}
        />

        {/* Icon */}
        <Ionicons
          name={subcategory.icon as any}
          size={18}
          color={Colors.textSecondary}
        />

        {/* Name */}
        <Text style={{
          fontSize: 14,
          fontWeight: '600',
          color: Colors.textPrimary,
          flex: 1,
        }}>
          {subcategory.name}
        </Text>

        {/* Status Badge */}
        {badge && (
          <View style={{
            backgroundColor: badge.bg,
            paddingHorizontal: 8,
            paddingVertical: 3,
            borderRadius: 10,
            marginRight: 6,
          }}>
            <Text style={{ fontSize: 11, color: badge.color, fontWeight: '600' }}>
              {badge.label}
            </Text>
          </View>
        )}

        {/* Appliance count */}
        <Text style={{ fontSize: 12, color: Colors.textMuted, marginRight: 6 }}>
          {appliances.length} item{appliances.length !== 1 ? 's' : ''}
        </Text>

        {/* Overflow menu */}
        <TouchableOpacity
          onPress={() => setShowMenu(!showMenu)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="ellipsis-horizontal" size={18} color={Colors.textMuted} />
        </TouchableOpacity>
      </TouchableOpacity>

      {/* Overflow Menu */}
      {showMenu && (
        <View style={{
          position: 'absolute',
          top: 40,
          right: 8,
          backgroundColor: Colors.card,
          borderRadius: 8,
          borderWidth: 1,
          borderColor: Colors.border,
          zIndex: 100,
          shadowColor: '#000',
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 5,
          minWidth: 180,
        }}>
          <TouchableOpacity
            onPress={() => { setShowMenu(false); onAddAppliance(subcategory.id); }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              padding: 12,
              borderBottomWidth: 1,
              borderBottomColor: Colors.border,
            }}>
            <Ionicons name="add-circle-outline" size={16} color={Colors.primary} />
            <Text style={{ fontSize: 13, color: Colors.textPrimary }}>Add Appliance</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              setShowMenu(false);
              onDeleteSubcategory(subcategory.id, subcategory.name);
            }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              padding: 12,
            }}>
            <Ionicons name="trash-outline" size={16} color={Colors.danger} />
            <Text style={{ fontSize: 13, color: Colors.danger }}>Delete Sub-category</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Expanded Content — Appliance List */}
      {expanded && (
        <View style={{
          borderTopWidth: 1,
          borderTopColor: Colors.border,
          padding: 12,
          gap: 8,
        }}>
          {appliances.length === 0 ? (
            <TouchableOpacity
              onPress={() => onAddAppliance(subcategory.id)}
              style={{
                paddingVertical: 16,
                alignItems: 'center',
                borderWidth: 1,
                borderColor: Colors.border,
                borderRadius: 8,
                borderStyle: 'dashed',
                gap: 6,
              }}>
              <Ionicons name="add-circle-outline" size={22} color={Colors.textMuted} />
              <Text style={{ fontSize: 13, color: Colors.textMuted }}>
                No appliances yet — tap to add
              </Text>
            </TouchableOpacity>
          ) : (
            (appliances as any[]).map((appliance) => {
              const appTasks = (tasks as any[]).filter(t => t.appliance_id === appliance.id);
              const warrantyDays = getDaysUntil(appliance.warranty_expiry);
              return (
                <View key={appliance.id} style={{
                  backgroundColor: Colors.background,
                  borderRadius: 8,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: Colors.border,
                }}>
                  {/* Appliance Header */}
                  <View style={{
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    marginBottom: 6,
                  }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{
                        fontSize: 14,
                        fontWeight: '700',
                        color: Colors.textPrimary,
                      }}>
                        {appliance.name}
                      </Text>
                      {appliance.model_number && (
                        <Text style={{ fontSize: 12, color: Colors.textSecondary, marginTop: 2 }}>
                          Model: {appliance.model_number}
                        </Text>
                      )}
                      {appliance.manufacturer && (
                        <Text style={{ fontSize: 12, color: Colors.textSecondary }}>
                          {appliance.manufacturer}
                        </Text>
                      )}
                      {appliance.warranty_expiry && (
                        <Text style={{
                          fontSize: 12,
                          color: warrantyDays !== null && warrantyDays <= 60 ? Colors.warning : Colors.success,
                          marginTop: 2,
                        }}>
                          Warranty: {warrantyDays !== null && warrantyDays < 0
                            ? 'Expired'
                            : warrantyDays !== null && warrantyDays <= 60
                            ? `Expires in ${warrantyDays} days`
                            : appliance.warranty_expiry}
                        </Text>
                      )}
                    </View>
                    <TouchableOpacity
                      onPress={() => handleDeleteAppliance(appliance.id, appliance.name)}
                      style={{ padding: 4 }}>
                      <Ionicons name="trash-outline" size={14} color={Colors.danger} />
                    </TouchableOpacity>
                  </View>

                  {/* Tasks for this appliance */}
                  {appTasks.length > 0 && (
                    <View style={{ marginTop: 6, gap: 4 }}>
                      {appTasks.map((task: any) => (
                        <View key={task.id} style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          backgroundColor: Colors.card,
                          borderRadius: 6,
                          paddingHorizontal: 10,
                          paddingVertical: 6,
                        }}>
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 13, color: Colors.textPrimary }}>
                              {task.task_name}
                            </Text>
                            {task.next_due_date && (
                              <Text style={{
                                fontSize: 11,
                                color: task.status === 'overdue' ? Colors.danger : Colors.textMuted,
                              }}>
                                Due: {task.next_due_date}
                              </Text>
                            )}
                          </View>
                          {task.status !== 'done' && (
                            <TouchableOpacity
                              onPress={() => updateApplianceTaskStatus(task.id, 'done')}
                              style={{
                                backgroundColor: Colors.primaryLight,
                                paddingHorizontal: 10,
                                paddingVertical: 4,
                                borderRadius: 6,
                              }}>
                              <Text style={{ fontSize: 11, color: Colors.primary, fontWeight: '600' }}>
                                Done
                              </Text>
                            </TouchableOpacity>
                          )}
                          {task.status === 'done' && (
                            <Ionicons name="checkmark-circle" size={18} color={Colors.success} />
                          )}
                        </View>
                      ))}
                    </View>
                  )}

                  {/* Notes */}
                  {appliance.notes && (
                    <Text style={{
                      fontSize: 12,
                      color: Colors.textMuted,
                      marginTop: 6,
                      fontStyle: 'italic',
                    }}>
                      {appliance.notes}
                    </Text>
                  )}
                </View>
              );
            })
          )}

          {/* Add Appliance Button */}
          {appliances.length > 0 && (
            <TouchableOpacity
              onPress={() => onAddAppliance(subcategory.id)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                paddingVertical: 8,
                borderWidth: 1,
                borderColor: Colors.primary,
                borderRadius: 8,
                borderStyle: 'dashed',
                marginTop: 4,
              }}>
              <Ionicons name="add" size={14} color={Colors.primary} />
              <Text style={{ fontSize: 13, color: Colors.primary, fontWeight: '600' }}>
                Add Another Appliance
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}
