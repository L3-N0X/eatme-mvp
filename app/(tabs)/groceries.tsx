import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/utils/supabase';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useFocusEffect } from '@react-navigation/native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  RefreshControl,
  Animated as RNAnimated,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

type GroceryItem = {
  id: number;
  name: string;
  best_before: string;
  comment: string;
};

export default function GroceriesScreen() {
  const { user } = useAuth();
  const [items, setItems] = useState<GroceryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Modal state
  const [modalVisible, setModalVisible] = useState(false);
  const [editingItemId, setEditingItemId] = useState<number | null>(null);
  const [newItemName, setNewItemName] = useState('');
  const [newItemComment, setNewItemComment] = useState('');
  const [bestBeforeDate, setBestBeforeDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [adding, setAdding] = useState(false);
  const [deleteConfirmVisible, setDeleteConfirmVisible] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<number | null>(null);

  const panY = React.useRef(new RNAnimated.Value(1000)).current;

  React.useEffect(() => {
    if (modalVisible) {
      panY.setValue(1000);
      RNAnimated.spring(panY, {
        toValue: 0,
        useNativeDriver: true,
        bounciness: 0,
        speed: 14,
      }).start();
    }
  }, [modalVisible, panY]);

  const closeModal = React.useCallback(() => {
    RNAnimated.timing(panY, {
      toValue: 1000,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setModalVisible(false);
    });
  }, [panY]);

  const panResponder = React.useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => gestureState.dy > 0,
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          panY.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy > 150 || gestureState.vy > 1.5) {
          closeModal();
        } else {
          RNAnimated.spring(panY, {
            toValue: 0,
            useNativeDriver: true,
            bounciness: 0,
          }).start();
        }
      },
    })
  ).current;

  useFocusEffect(
    useCallback(() => {
      if (user) {
        fetchGroceries(true);
      }
    }, [user])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchGroceries(true);
    setRefreshing(false);
  }, []);

  const openAddModal = () => {
    setEditingItemId(null);
    setNewItemName('');
    setNewItemComment('');
    setBestBeforeDate(new Date());
    setModalVisible(true);
  };

  const openEditModal = (item: GroceryItem) => {
    setEditingItemId(item.id);
    setNewItemName(item.name);
    setNewItemComment(item.comment || '');
    setBestBeforeDate(new Date(item.best_before));
    setModalVisible(true);
  };

  async function fetchGroceries(hideLoader = false) {
    if (!hideLoader) setLoading(true);
    const { data, error } = await supabase
      .from('groceries')
      .select('*')
      .order('best_before', { ascending: true });

    if (error) {
      console.error('Error fetching groceries:', error);
    } else {
      setItems(data || []);
    }
    setLoading(false);
  }

  async function saveGrocery() {
    if (!newItemName.trim()) {
      Alert.alert('Validation', 'Please enter a grocery name.');
      return;
    }

    setAdding(true);

    if (editingItemId) {
      const { data, error } = await supabase
        .from('groceries')
        .update({
          name: newItemName,
          best_before: bestBeforeDate.toISOString().split('T')[0],
          comment: newItemComment,
        })
        .eq('id', editingItemId)
        .select()
        .single();

      if (error) {
        Alert.alert('Error', error.message);
      } else if (data) {
        setItems(prev =>
          prev
            .map(item => (item.id === editingItemId ? data : item))
            .sort((a, b) => new Date(a.best_before).getTime() - new Date(b.best_before).getTime())
        );
        closeModal();
      }
    } else {
      const { data, error } = await supabase
        .from('groceries')
        .insert([
          {
            user_id: user?.id,
            name: newItemName,
            best_before: bestBeforeDate.toISOString().split('T')[0],
            comment: newItemComment,
          },
        ])
        .select()
        .single();

      if (error) {
        Alert.alert('Error', error.message);
      } else if (data) {
        setItems(prev =>
          [...prev, data].sort(
            (a, b) => new Date(a.best_before).getTime() - new Date(b.best_before).getTime()
          )
        );
        closeModal();
      }
    }
  }

  async function deleteGrocery(id: number) {
    const { error } = await supabase.from('groceries').delete().eq('id', id);
    if (error) {
      Alert.alert('Error deleting', error.message);
    } else {
      setItems(items.filter(item => item.id !== id));
    }
  }

  const renderItem = ({ item }: { item: GroceryItem }) => {
    const dateObj = new Date(item.best_before);
    const isExpired = dateObj < new Date(new Date().setHours(0, 0, 0, 0));

    const useRenderRightActions = (
      progress: SharedValue<number>,
      translation: SharedValue<number>
    ) => {
      const styleAnimation = useAnimatedStyle(() => {
        return {
          transform: [{ translateX: translation.value + 90 }],
        };
      });

      return (
        <Animated.View style={styleAnimation}>
          <TouchableOpacity
            style={styles.deleteAction}
            onPress={() => {
              setItemToDelete(item.id);
              setDeleteConfirmVisible(true);
            }}
            activeOpacity={0.8}>
            <MaterialIcons name="delete-outline" size={28} color="#fff" />
            <Text style={styles.deleteActionText}>Delete</Text>
          </TouchableOpacity>
        </Animated.View>
      );
    };

    return (
      <Swipeable renderRightActions={useRenderRightActions} overshootRight={false}>
        <TouchableOpacity
          style={[styles.listItem, isExpired && styles.listItemExpired]}
          onPress={() => openEditModal(item)}
          activeOpacity={0.7}>
          <Text style={styles.itemName}>{item.name}</Text>
          {item.comment ? <Text style={styles.itemComment}>{item.comment}</Text> : null}
          <View style={styles.dateRow}>
            <MaterialIcons name="event" size={16} color={isExpired ? '#b91c1c' : '#6c584c'} />
            <Text style={[styles.itemDate, isExpired && styles.itemDateExpired]}>
              {dateObj.toLocaleDateString()} {isExpired ? '(Expired)' : ''}
            </Text>
          </View>
        </TouchableOpacity>
      </Swipeable>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Fridge</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#adc178" style={styles.loader} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={item => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={[styles.listContainer, items.length === 0 && { flex: 1 }]}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>Your fridge is empty!</Text>
              <Text style={styles.emptyStateSub}>Add some groceries to keep track of them.</Text>
            </View>
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#283618"
              colors={['#283618']}
            />
          }
        />
      )}

      <TouchableOpacity
        style={styles.scanFab}
        onPress={() => router.push('/scanner')}
        activeOpacity={0.8}>
        <MaterialIcons name="qr-code-scanner" size={28} color="#283618" />
      </TouchableOpacity>

      <TouchableOpacity style={styles.fab} onPress={openAddModal} activeOpacity={0.8}>
        <MaterialIcons name="add" size={28} color="#283618" />
      </TouchableOpacity>

      <Modal
        animationType="fade"
        transparent={true}
        visible={modalVisible}
        onRequestClose={closeModal}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={closeModal}
          />
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={{ flex: 1, justifyContent: 'flex-end' }}
            pointerEvents="box-none">
            <RNAnimated.View
              style={[styles.modalContent, { transform: [{ translateY: panY }] }]}
              {...panResponder.panHandlers}>
              <View style={styles.handleContainer}>
                <View style={styles.handle} />
              </View>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {editingItemId ? 'Edit Grocery' : 'Add to Fridge'}
                </Text>
                <TouchableOpacity onPress={closeModal}>
                  <Text style={styles.closeModalText}>Close</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.formContainer}>
                <View style={styles.inputWrapper}>
                  <Text style={styles.inputLabel}>Name</Text>
                  <TextInput
                    style={styles.input}
                    value={newItemName}
                    onChangeText={setNewItemName}
                    placeholder="e.g., Milk, Eggs, Spinach"
                    placeholderTextColor="#a98467"
                  />
                </View>

                <View style={styles.inputWrapper}>
                  <Text style={styles.inputLabel}>Best Before Date</Text>
                  <TouchableOpacity
                    style={styles.datePickerButton}
                    onPress={() => setShowDatePicker(true)}
                    activeOpacity={0.7}>
                    <Text style={styles.datePickerText}>{bestBeforeDate.toLocaleDateString()}</Text>
                  </TouchableOpacity>

                  {showDatePicker && (
                    <DateTimePicker
                      value={bestBeforeDate}
                      mode="date"
                      display="default"
                      onChange={(event, date) => {
                        setShowDatePicker(false);
                        if (date) setBestBeforeDate(date);
                      }}
                    />
                  )}
                </View>

                <View style={styles.inputWrapper}>
                  <Text style={styles.inputLabel}>Comment (Optional)</Text>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    value={newItemComment}
                    onChangeText={setNewItemComment}
                    placeholder="e.g., Half empty, use soon"
                    placeholderTextColor="#a98467"
                    multiline
                    numberOfLines={3}
                  />
                </View>

                {adding ? (
                  <ActivityIndicator size="large" color="#adc178" style={{ marginTop: 20 }} />
                ) : (
                  <View style={styles.actionButtonsContainer}>
                    {editingItemId && (
                      <TouchableOpacity
                        style={styles.deleteButton}
                        onPress={() => {
                          setItemToDelete(editingItemId);
                          setDeleteConfirmVisible(true);
                        }}
                        activeOpacity={0.8}>
                        <MaterialIcons name="delete-outline" size={22} color="#fff" />
                        <Text style={styles.deleteButtonText}>Delete</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      style={[styles.primaryButton, { flex: editingItemId ? 1.5 : 1 }]}
                      onPress={saveGrocery}
                      activeOpacity={0.8}>
                      <MaterialIcons name="check" size={22} color="#f0ead2" />
                      <Text style={styles.primaryButtonText}>
                        {editingItemId ? 'Save Changes' : 'Save Grocery'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </RNAnimated.View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      <Modal
        animationType="fade"
        transparent={true}
        visible={deleteConfirmVisible}
        onRequestClose={() => {
          setDeleteConfirmVisible(false);
          setItemToDelete(null);
        }}>
        <View style={styles.confirmOverlay}>
          <View style={styles.confirmBox}>
            <Text style={styles.confirmTitle}>Delete Item</Text>
            <Text style={styles.confirmText}>Are you sure you want to delete this grocery?</Text>
            <View style={styles.confirmActions}>
              <TouchableOpacity
                style={styles.confirmCancelButton}
                onPress={() => {
                  setDeleteConfirmVisible(false);
                  setItemToDelete(null);
                }}
                activeOpacity={0.8}>
                <Text style={styles.confirmCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmDeleteButton}
                onPress={() => {
                  const id = itemToDelete || editingItemId;
                  if (id) {
                    deleteGrocery(id);
                    closeModal();
                  }
                  setDeleteConfirmVisible(false);
                  setItemToDelete(null);
                }}
                activeOpacity={0.8}>
                <Text style={styles.confirmDeleteText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f0ead2',
  },
  header: {
    paddingTop: 16,
    paddingHorizontal: 24,
    paddingBottom: 16,
    backgroundColor: '#f0ead2',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: '#283618',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    letterSpacing: -0.5,
  },
  scanButton: {
    padding: 10,
    backgroundColor: '#e8f3ea',
    borderRadius: 16,
  },
  loader: {
    marginTop: 40,
  },
  listContainer: {
    paddingBottom: 100,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyStateText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#283618',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    marginBottom: 8,
  },
  emptyStateSub: {
    fontSize: 16,
    color: '#606c38',
    textAlign: 'center',
  },
  listItem: {
    backgroundColor: 'transparent',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#6c584c',
  },
  listItemExpired: {
    backgroundColor: '#fef2f2',
  },
  itemName: {
    fontSize: 24,
    fontWeight: '800',
    color: '#283618',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    marginBottom: 4,
    letterSpacing: -0.5,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 6,
  },
  itemDate: {
    fontSize: 14,
    fontWeight: '600',
    color: '#606c38',
  },
  itemDateExpired: {
    color: '#b91c1c',
  },
  itemComment: {
    fontSize: 15,
    color: '#6c584c',
    lineHeight: 22,
    marginTop: 2,
  },
  deleteAction: {
    backgroundColor: '#991b1b',
    justifyContent: 'center',
    alignItems: 'center',
    width: 90,
    height: '100%',
  },
  deleteActionText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 12,
    marginTop: 4,
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 90,
    width: 58,
    height: 58,
    backgroundColor: '#adc178',
    borderRadius: 29,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#a98467',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  scanFab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    backgroundColor: '#adc178',
    width: 58,
    height: 58,
    borderRadius: 29,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#a98467',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  fabText: {
    color: '#283618',
    fontSize: 18,
    fontWeight: '800',
  },
  confirmOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(40, 54, 24, 0.4)',
  },
  confirmBox: {
    backgroundColor: '#f0ead2',
    borderRadius: 24,
    padding: 24,
    width: '80%',
    alignItems: 'center',
    shadowColor: '#a98467',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 10,
  },
  confirmTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#283618',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  confirmText: {
    fontSize: 16,
    color: '#606c38',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  confirmActions: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  confirmCancelButton: {
    flex: 1,
    paddingVertical: 14,
    backgroundColor: '#e6e0c8',
    borderRadius: 16,
    alignItems: 'center',
  },
  confirmCancelText: {
    color: '#6c584c',
    fontSize: 16,
    fontWeight: '700',
  },
  confirmDeleteButton: {
    flex: 1,
    paddingVertical: 14,
    backgroundColor: '#991b1b',
    borderRadius: 16,
    alignItems: 'center',
  },
  confirmDeleteText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(40, 54, 24, 0.4)',
  },
  handleContainer: {
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 16,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: '#a98467',
    borderRadius: 2,
  },
  modalContent: {
    backgroundColor: '#f0ead2',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#283618',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  closeModalText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#606c38',
    padding: 8,
  },
  formContainer: {
    gap: 16,
  },
  inputWrapper: {
    gap: 8,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#283618',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    marginLeft: 4,
  },
  input: {
    height: 56,
    backgroundColor: '#e6e0c8',
    borderRadius: 16,
    paddingHorizontal: 20,
    fontSize: 16,
    color: '#283618',
  },
  textArea: {
    height: 100,
    paddingTop: 16,
    textAlignVertical: 'top',
  },
  datePickerButton: {
    height: 56,
    backgroundColor: '#e6e0c8',
    borderRadius: 16,
    paddingHorizontal: 20,
    justifyContent: 'center',
  },
  datePickerText: {
    fontSize: 16,
    color: '#283618',
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  deleteButton: {
    flex: 1,
    backgroundColor: '#991b1b',
    height: 60,
    borderRadius: 30,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  primaryButton: {
    backgroundColor: '#283618',
    height: 60,
    borderRadius: 30,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#f0ead2',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
