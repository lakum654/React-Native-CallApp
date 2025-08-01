import React, { useEffect, useState } from 'react';
import {
  PermissionsAndroid,
  Platform,
  StatusBar,
  StyleSheet,
  useColorScheme,
  View,
  Text,
  FlatList,
  Alert,
  TextInput,
  Image,
  TouchableOpacity,
  Linking,
} from 'react-native';
import Contacts from 'react-native-contacts';
import Icon from 'react-native-vector-icons/Ionicons';
import ImmediatePhoneCall from 'react-native-immediate-phone-call';

async function requestContactsPermission() {
  if (Platform.OS === 'android') {
    try {
      const granted = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.READ_CONTACTS,
        PermissionsAndroid.PERMISSIONS.CALL_PHONE,
      ]);

      const readContactsGranted =
        granted['android.permission.READ_CONTACTS'] === PermissionsAndroid.RESULTS.GRANTED;
      const callPhoneGranted =
        granted['android.permission.CALL_PHONE'] === PermissionsAndroid.RESULTS.GRANTED;

      return readContactsGranted && callPhoneGranted;
    } catch (err) {
      console.warn('Permission error:', err);
      return false;
    }
  }
  return true;
}


function App() {
  const isDarkMode = useColorScheme() === 'dark';
  const [contacts, setContacts] = useState([]);
  const [filteredContacts, setFilteredContacts] = useState([]);
  const [searchText, setSearchText] = useState('');

  useEffect(() => {
    (async () => {
      const permissionGranted = await requestContactsPermission();
      if (permissionGranted) {
        Contacts.getAll()
          .then((contacts) => {
            setContacts(contacts);
            setFilteredContacts(contacts);
          })
          .catch((e) => {
            console.warn('Error fetching contacts', e);
            Alert.alert('Error', 'Failed to load contacts');
          });
      }
    })();
  }, []);

  const handleSearch = (text) => {
    setSearchText(text);
    const lower = text.toLowerCase();
    const filtered = contacts.filter(contact => {
      const name = contact.displayName || `${contact.givenName} ${contact.familyName}`;
      const phone = contact.phoneNumbers?.[0]?.number || '';
      return name.toLowerCase().includes(lower) || phone.includes(lower);
    });
    setFilteredContacts(filtered);
  };

  const sanitizeNumber = (phone) => {
    return phone.replace(/(?!^\+)\D/g, '');
  };

  const makeDirectCall = async (phone) => {
    if (!phone || phone === 'No number') return;

    const cleaned = sanitizeNumber(phone);

    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CALL_PHONE,
          {
            title: 'Call Permission',
            message: 'This app needs permission to place calls directly.',
            buttonPositive: 'OK',
          }
        );

        if (granted === PermissionsAndroid.RESULTS.GRANTED) {
          try {
            ImmediatePhoneCall.immediatePhoneCall(cleaned);
          } catch (err) {
            console.warn('ImmediatePhoneCall failed:', err);
            Alert.alert('Error', 'Direct call failed; opening dialer instead.');
            Linking.openURL(`tel:${cleaned}`).catch(() =>
              Alert.alert('Error', 'Unable to open dialer')
            );
          }
        } else {
          Alert.alert(
            'Permission Denied',
            'Cannot place call directly; opening dialer instead.'
          );
          Linking.openURL(`tel:${cleaned}`).catch(() =>
            Alert.alert('Error', 'Unable to open dialer')
          );
        }
      } catch (err) {
        console.warn('Permission request error:', err);
        Linking.openURL(`tel:${cleaned}`).catch(() =>
          Alert.alert('Error', 'Unable to open dialer')
        );
      }
    } else {
      // iOS: always goes through dialer prompt
      Linking.openURL(`tel:${cleaned}`).catch(() =>
        Alert.alert('Error', 'Unable to make a call')
      );
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F5F5" />

      {/* Header */}
      <View style={styles.header}>        
        <Text style={styles.headerTitle}>Contacts</Text>       
      </View>



      {/* Search Bar */}
      <View style={styles.searchWrapper}>
        <TextInput
          placeholder="Search"
          placeholderTextColor="#999"
          value={searchText}
          onChangeText={handleSearch}
          style={styles.searchInput}
        />
      </View>


      {/* Contact List */}
      <View style={{ flex: 1, backgroundColor: '#FFF' }}>
      <FlatList
        data={filteredContacts}
        keyExtractor={(item) => item.recordID}
        renderItem={({ item }) => {
          const name = item.displayName || `${item.givenName} ${item.familyName}`;
          const phone = item.phoneNumbers?.[0]?.number || 'No number';
          const avatarUri = item.thumbnailPath;
          const firstLetter = name?.trim()?.charAt(0)?.toUpperCase() || '?';

          return (
            <View style={styles.contactItem}>
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={styles.contactImage} />
              ) : (
                <View style={styles.initialsCircle}>
                  <Text style={styles.initialsText}>{firstLetter}</Text>
                </View>
              )}
              <View style={styles.contactDetails}>
                <Text style={styles.contactName}>{name}</Text>
                <Text style={styles.contactPhone}>{phone}</Text>
              </View>

              <TouchableOpacity
                onPress={() => makeDirectCall(phone)}
                style={styles.callButton}
              >
                <Icon name="call-outline" size={22} color="#2563EB" />
              </TouchableOpacity>

            </View>
          );
        }}
        ListEmptyComponent={<Text style={styles.empty}>No contacts found</Text>}
      />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    paddingTop: 52,
    paddingBottom: 12,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#ECECEC',
    position: 'relative',
  },
  headerTitle: {
    position: 'absolute',
    left: 0,
    right: 0,
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
  },

  backIcon: {
    fontSize: 24,
    color: '#6B7280',
  }, 
  addIcon: {
    fontSize: 26,
    color: '#2563EB',
  },
  searchWrapper: {
    paddingHorizontal: 20,
    marginVertical: 12,
  },
  searchInput: {
    backgroundColor: '#F3F4F6',
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#111827',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },

  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  contactName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  contactPhone: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  contactImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  initialsCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#DBEAFE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  initialsText: {
    color: '#2563EB',
    fontWeight: '600',
    fontSize: 18,
  },
  contactDetails: {
    marginLeft: 14,
    flex: 1,
  },   
  empty: {
    textAlign: 'center',
    fontSize: 16,
    color: '#9CA3AF',
    marginTop: 40,
  },
  callButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E0ECFF', // soft blue background (optional)
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  callIcon: {
    fontSize: 18,
    color: '#2563EB',
  }
});



export default App;
