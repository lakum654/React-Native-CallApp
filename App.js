import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/Ionicons';

import Contact from './Contacts';
import Recent from './Recent';

// Disable react-native-screens if installed
try {
  const { enableScreens } = require('react-native-screens');
  enableScreens(false);
} catch (e) {
  // Do nothing if not installed
}

const Tab = createBottomTabNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarIcon: ({ color, size }) => {
            let iconName;
            if (route.name === 'Contacts') {
              iconName = 'people';
            } else if (route.name === 'Recent') {
              iconName = 'time';
            }
            return <Icon name={iconName} size={size} color={color} />;
          },
          tabBarActiveTintColor: '#007bff',
          tabBarInactiveTintColor: 'gray',
        })}
      >
        <Tab.Screen name="Contacts" component={Contact} />
        <Tab.Screen name="Recent" component={Recent} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
