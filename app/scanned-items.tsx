import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/utils/supabase';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Animated as RNAnimated,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type ScannedProduct = {
  id: string;
  barcode: string;
  name: string;
  imageUrl: string | null;
  found: boolean;
  best_before: string;
  edited?: boolean;
};

export default function ScannedItemsScreen() {
  const { barcodes } = useLocalSearchParams();
  const { user } = useAuth();
  const [items, setItems] = useState<ScannedProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Edit Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState<ScannedProduct | null>(null);
  const [editName, setEditName] = useState('');
  const [editDate, setEditDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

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

  const parsedBarcodes: string[] = barcodes ? JSON.parse(barcodes as string) : [];

  useEffect(() => {
    fetchProductDetails();
  }, []);

  async function fetchProductDetails() {
    setLoading(true);
    const uniqueBarcodes = [...new Set(parsedBarcodes)];
    const defaultDate = new Date().toISOString().split('T')[0];

    const fetchPromises = uniqueBarcodes.map(async barcode => {
      try {
        const response = await fetch(
          `https://world.openfoodfacts.org/api/v0/product/${barcode}.json`
        );

        // Ensure we don't try to parse HTML as JSON if the API returns an error page
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const data = await response.json();
          if (data.status === 1 && data.product) {
            return {
              barcode,
              name: data.product.product_name || `Unknown Product (${barcode})`,
              imageUrl: data.product.image_front_small_url || data.product.image_url || null,
              found: true,
              best_before: defaultDate,
              edited: false,
            };
          }
        } else {
          console.log(`Received non-JSON response for barcode: ${barcode}`);
        }
      } catch (error) {
        console.log('Error fetching barcode:', barcode, error);
      }
      return {
        barcode,
        name: `Unknown Product (${barcode})`,
        imageUrl: null,
        found: false,
        best_before: defaultDate,
        edited: false,
      };
    });

    const results = await Promise.all(fetchPromises);
    const lookupMap = new Map(results.map(r => [r.barcode, r]));

    const itemsList = parsedBarcodes.map((barcode, index) => ({
      id: `${barcode}-${index}`,
      ...lookupMap.get(barcode)!,
    }));

    setItems(itemsList);
    setLoading(false);
  }

  const openEditModal = (item: ScannedProduct) => {
    setEditingItem(item);
    setEditName(item.name);
    setEditDate(new Date(item.best_before));
    setModalVisible(true);
  };

  const saveEdit = () => {
    if (!editingItem) return;

    setItems(prev =>
      prev.map(item => {
        if (item.id === editingItem.id) {
          return {
            ...item,
            name: editName,
            best_before: editDate.toISOString().split('T')[0],
            edited: true,
          };
        }
        return item;
      })
    );
    closeModal();
  };

  async function saveGroceries() {
    const validItems = items.filter(item => item.found || item.edited);
    if (validItems.length === 0) return;

    setSaving(true);

    const inserts = validItems.map(item => ({
      user_id: user?.id,
      name: item.name,
      best_before: item.best_before,
    }));

    const { error } = await supabase.from('groceries').insert(inserts);

    setSaving(false);

    if (error) {
      alert(error.message);
    } else {
      router.dismissAll();
    }
  }

  const renderItem = ({ item }: { item: ScannedProduct }) => (
    <TouchableOpacity
      style={styles.listItem}
      onPress={() => openEditModal(item)}
      activeOpacity={0.7}>
      {item.imageUrl ? (
        <Image source={item.imageUrl} style={styles.productImage} contentFit="contain" />
      ) : (
        <View style={styles.placeholderImage}>
          <MaterialIcons name="fastfood" size={24} color="#6c584c" />
        </View>
      )}
      <View style={styles.itemDetails}>
        <Text style={styles.itemName} numberOfLines={2}>
          {item.name}
        </Text>
        <Text style={styles.itemBarcode}>{item.barcode}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 4 }}>
          <MaterialIcons name="event" size={14} color="#606c38" />
          <Text style={{ fontSize: 13, color: '#606c38' }}>
            {new Date(item.best_before).toLocaleDateString()}
          </Text>
        </View>
      </View>
      {!item.found && !item.edited && (
        <MaterialIcons name="error-outline" size={24} color="#991b1b" />
      )}
    </TouchableOpacity>
  );

  const notFoundCount = items.filter(i => !i.found && !i.edited).length;
  const validItemsCount = items.filter(i => i.found || i.edited).length;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.8}>
          <MaterialIcons name="arrow-back" size={28} color="#283618" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Scanned Items</Text>
        <View style={{ width: 48 }} />
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#adc178" />
          <Text style={styles.loadingText}>Looking up products...</Text>
        </View>
      ) : (
        <>
          <FlatList
            data={items}
            keyExtractor={item => item.id}
            renderItem={renderItem}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
          />

          <View style={styles.footer}>
            <View style={styles.summaryContainer}>
              <Text style={styles.summaryText}>
                Total Scanned: <Text style={styles.summaryBold}>{items.length}</Text>
              </Text>
              <Text style={styles.summaryText}>
                Unable to lookup:{' '}
                <Text style={[styles.summaryBold, notFoundCount > 0 && styles.errorText]}>
                  {notFoundCount}
                </Text>
              </Text>
            </View>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={saveGroceries}
              activeOpacity={0.8}
              disabled={saving || validItemsCount === 0}>
              {saving ? (
                <ActivityIndicator color="#f0ead2" />
              ) : (
                <>
                  <MaterialIcons name="add" size={24} color="#f0ead2" />
                  <Text style={styles.primaryButtonText}>Add to Fridge</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </>
      )}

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
                <Text style={styles.modalTitle}>Edit Item</Text>
                <TouchableOpacity onPress={closeModal}>
                  <Text style={styles.closeModalText}>Close</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.formContainer}>
                <View style={styles.inputWrapper}>
                  <Text style={styles.inputLabel}>Name</Text>
                  <TextInput
                    style={styles.input}
                    value={editName}
                    onChangeText={setEditName}
                    placeholder="e.g., Milk, Eggs"
                    placeholderTextColor="#a98467"
                  />
                </View>

                <View style={styles.inputWrapper}>
                  <Text style={styles.inputLabel}>Best Before Date</Text>
                  <TouchableOpacity
                    style={styles.datePickerButton}
                    onPress={() => setShowDatePicker(true)}
                    activeOpacity={0.7}>
                    <Text style={styles.datePickerText}>{editDate.toLocaleDateString()}</Text>
                  </TouchableOpacity>

                  {showDatePicker && (
                    <DateTimePicker
                      value={editDate}
                      mode="date"
                      display="default"
                      onChange={(event, date) => {
                        setShowDatePicker(false);
                        if (date) setEditDate(date);
                      }}
                    />
                  )}
                </View>

                <TouchableOpacity
                  style={styles.saveModalButton}
                  onPress={saveEdit}
                  activeOpacity={0.8}>
                  <MaterialIcons name="check" size={22} color="#f0ead2" />
                  <Text style={styles.saveModalButtonText}>Save Item</Text>
                </TouchableOpacity>
              </View>
            </RNAnimated.View>
          </KeyboardAvoidingView>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 16,
  },
  backButton: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#283618',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#606c38',
  },
  listContainer: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#6c584c',
  },
  productImage: {
    width: 50,
    height: 50,
    borderRadius: 8,
    backgroundColor: '#fff',
  },
  placeholderImage: {
    width: 50,
    height: 50,
    borderRadius: 8,
    backgroundColor: '#e3d5ca',
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemDetails: {
    flex: 1,
    marginLeft: 16,
    marginRight: 8,
  },
  itemName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#283618',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    marginBottom: 4,
  },
  itemBarcode: {
    fontSize: 14,
    color: '#606c38',
  },
  footer: {
    padding: 24,
    backgroundColor: '#e6e0c8',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 20,
  },
  summaryContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  summaryText: {
    fontSize: 16,
    color: '#283618',
  },
  summaryBold: {
    fontWeight: 'bold',
  },
  errorText: {
    color: '#991b1b',
  },
  primaryButton: {
    backgroundColor: '#283618',
    height: 60,
    borderRadius: 30,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  primaryButtonText: {
    color: '#f0ead2',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.5,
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
  saveModalButton: {
    backgroundColor: '#283618',
    height: 60,
    borderRadius: 30,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  saveModalButtonText: {
    color: '#f0ead2',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
