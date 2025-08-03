import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  SectionList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  PermissionsAndroid,
  Platform,
  Linking,
  Alert,
  Image,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import CallLogs from 'react-native-call-log';
import GraphemeSplitter from 'grapheme-splitter';
import ImmediatePhoneCall from 'react-native-immediate-phone-call';
import Contacts from 'react-native-contacts';

async function requestPermissions() {
  const granted = await PermissionsAndroid.requestMultiple([
    PermissionsAndroid.PERMISSIONS.READ_CONTACTS,
    PermissionsAndroid.PERMISSIONS.CALL_PHONE,
    PermissionsAndroid.PERMISSIONS.READ_CALL_LOG,
  ]);
  return Object.values(granted).every(
    status => status === PermissionsAndroid.RESULTS.GRANTED,
  );
}

export default function Recent() {
  const [logs, setLogs] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [search, setSearch] = useState('');
  const splitter = new GraphemeSplitter();

  useEffect(() => {
    (async () => {
      const hasPermission = await requestPermissions();
      if (hasPermission) {
        try {
          const callLogs = await CallLogs.load(150);
          setLogs(callLogs);

          // Load all contacts for matching images
          const allContacts = await Contacts.getAll();
          setContacts(allContacts);
        } catch (e) {
          console.log('Error fetching call logs or contacts', e);
        }
      }
    })();
  }, []);

  // Filtered Logs
  const filteredLogs = logs.filter(log =>
    (log.name || log.phoneNumber).toLowerCase().includes(search.toLowerCase()),
  );

  // Group logs by Today, Yesterday, Older
  const sections = getGroupedSections(filteredLogs);

  const getAvatarContent = (name, phoneNumber) => {
    if (name) {
      const graphemes = splitter.splitGraphemes(name.trim());
      const firstChar = graphemes[0] || phoneNumber.charAt(0);
      return /^[a-zA-Z0-9]$/.test(firstChar)
        ? firstChar.toUpperCase()
        : firstChar;
    }
    return phoneNumber.charAt(0);
  };

  const getContactImage = phoneNumber => {
    if (!phoneNumber) return null;
    const cleaned = phoneNumber.replace(/\D/g, '');

    const matchedContact = contacts.find(contact =>
      contact.phoneNumbers.some(
        num => num.number.replace(/\D/g, '').endsWith(cleaned.slice(-7)), // match last 7 digits
      ),
    );

    return matchedContact?.thumbnailPath || null;
  };

  function formatDuration(seconds) {
    if (!seconds || isNaN(seconds)) return '0s';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
  }

  const sanitizeNumber = phone => {
    return phone.replace(/(?!^\+)\D/g, '');
  };

  const makeDirectCall = async phone => {
    if (!phone) return;
    const cleaned = sanitizeNumber(phone);

    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CALL_PHONE,
          {
            title: 'Call Permission',
            message: 'This app needs permission to place calls directly.',
            buttonPositive: 'OK',
          },
        );

        if (granted === PermissionsAndroid.RESULTS.GRANTED) {
          try {
            ImmediatePhoneCall.immediatePhoneCall(cleaned);
          } catch (err) {
            console.warn('ImmediatePhoneCall failed:', err);
            Alert.alert('Error', 'Direct call failed; opening dialer instead.');
            Linking.openURL(`tel:${cleaned}`);
          }
        } else {
          Linking.openURL(`tel:${cleaned}`);
        }
      } catch (err) {
        Linking.openURL(`tel:${cleaned}`);
      }
    } else {
      Linking.openURL(`tel:${cleaned}`);
    }
  };

  const renderItem = ({ item }) => {
    const initials = getAvatarContent(item.name, item.phoneNumber);
    const avatarUri = getContactImage(item.phoneNumber);

    return (
      <View style={styles.contactItem}>
        {avatarUri ? (
          <Image source={{ uri: avatarUri }} style={styles.contactImage} />
        ) : (
          <View style={styles.initialsCircle}>
            <Text style={styles.initialsText}>{initials}</Text>
          </View>
        )}

        <View style={styles.contactDetails}>
          <Text style={styles.contactName}>{item.name || 'Unknown'}</Text>
          <Text style={styles.contactPhone}>{item.phoneNumber}</Text>
          <Text style={[styles.callType, getTypeColor(item.type)]}>
            {item.type} • {formatDuration(item.duration)}
          </Text>
          <Text style={[styles.callType, getTypeColor(item.type)]}>
            {new Date(parseInt(item.timestamp, 10)).toLocaleString()}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.callButton}
          onPress={() => makeDirectCall(item.phoneNumber)}
        >
          <Icon name="call-outline" style={styles.callIcon} />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Recents</Text>
      </View>

      {/* Search */}
      <View style={styles.searchWrapper}>
        <TextInput
          placeholder="Search recents"
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {/* Call Logs */}
      {sections.length === 0 ? (
        <Text style={styles.empty}>No call logs found.</Text>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item, index) => index.toString()}
          renderItem={renderItem}
          renderSectionHeader={({ section: { title } }) => (
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionHeaderText}>{title}</Text>
            </View>
          )}
        />
      )}
    </View>
  );
}

function getGroupedSections(logs) {
  const today = [];
  const yesterday = [];
  const older = [];

  const now = new Date();
  const todayDate = now.setHours(0, 0, 0, 0);
  const yesterdayDate = todayDate - 24 * 60 * 60 * 1000;

  logs.forEach(log => {
    const logDate = parseInt(log.timestamp, 10);
    if (logDate >= todayDate) {
      today.push(log);
    } else if (logDate >= yesterdayDate) {
      yesterday.push(log);
    } else {
      older.push(log);
    }
  });

  const sections = [];
  if (today.length) sections.push({ title: 'Today', data: today });
  if (yesterday.length) sections.push({ title: 'Yesterday', data: yesterday });
  if (older.length) sections.push({ title: 'Older', data: older });
  return sections;
}

function getTypeColor(type) {
  switch (type) {
    case 'INCOMING':
      return { color: '#16A34A' }; // green
    case 'OUTGOING':
      return { color: '#2563EB' }; // blue
    case 'MISSED':
      return { color: '#DC2626' }; // red
    default:
      return { color: '#6B7280' };
  }
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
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
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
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
  sectionHeader: {
    paddingVertical: 6,
    paddingHorizontal: 20,
    backgroundColor: '#F9FAFB',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  sectionHeaderText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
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
  contactImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  contactDetails: {
    marginLeft: 14,
    flex: 1,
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
  callType: {
    fontSize: 13,
    marginTop: 2,
  },
  callButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E0ECFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
    borderWidth: 2,
    borderColor: '#E0ECFF',
  },
  callIcon: {
    fontSize: 18,
    color: '#2563EB',
  },
  empty: {
    textAlign: 'center',
    fontSize: 16,
    color: '#9CA3AF',
    marginTop: 40,
  },
});
