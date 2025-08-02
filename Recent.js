import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  SectionList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  PermissionsAndroid,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import CallLogs from 'react-native-call-log';
import GraphemeSplitter from 'grapheme-splitter';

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

function Recent() {
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    (async () => {
      const hasPermission = await requestPermissions();
      if (hasPermission) {
        try {
          const callLogs = await CallLogs.load(150);
          setLogs(callLogs);
        } catch (e) {
          console.log('Error fetching call logs', e);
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

  const splitter = new GraphemeSplitter();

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

  function formatDuration(seconds) {
    if (!seconds || isNaN(seconds)) return '0s';

    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;

    if (mins > 0) {
      return `${mins}m ${secs}s`;
    }
    return `${secs}s`;
  }

  const renderItem = ({ item }) => {
    const initials = getAvatarContent(item.name, item.phoneNumber);

    return (
      <View style={styles.contactItem}>
        <View style={styles.initialsCircle}>
          <Text style={styles.initialsText}>{initials}</Text>
        </View>

        <View style={styles.contactDetails}>
          <Text style={styles.contactName}>{item.name || 'Unknown'}</Text>
          <Text style={styles.contactPhone}>{item.phoneNumber}</Text>
          <Text style={[styles.callType, getTypeColor(item.type)]}>
            {item.type} • {formatDuration(item.duration)}
          </Text>
          <Text style={[styles.callType, getTypeColor(item.type)]}>
            {item.dateTime}
          </Text>
        </View>

        <TouchableOpacity style={styles.callButton}>
          <Icon name="call-outline" style={styles.callIcon} />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Icon name="chevron-back" style={styles.backIcon} />
        <Text style={styles.headerTitle}>Recents</Text>
      </View>

      {/* Search */}
      <View style={styles.searchWrRecenter}>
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
  searchWrRecenter: {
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

export default Recent;
