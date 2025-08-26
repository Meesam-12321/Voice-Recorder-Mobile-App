import React from 'react';
import { TouchableOpacity, StyleSheet, View, Animated } from 'react-native';
import { useTheme } from '../contexts/ThemeContext';

interface ThemeToggleProps {
  onToggle: () => void;
  isDarkMode: boolean;
}

const ThemeToggle: React.FC<ThemeToggleProps> = ({ onToggle, isDarkMode }) => {
  const { theme } = useTheme();
  
  // Animation value for smooth transition
  const animatedValue = new Animated.Value(isDarkMode ? 1 : 0);
  
  React.useEffect(() => {
    Animated.timing(animatedValue, {
      toValue: isDarkMode ? 1 : 0,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [isDarkMode]);

  const translateX = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [3, 27],
  });

  const toggleBackgroundColor = isDarkMode ? '#2C2C2E' : '#E5E5EA';
  const toggleColor = isDarkMode ? '#007AFF' : '#FFD60A';

  return (
    <TouchableOpacity
      style={[
        styles.container,
        {
          backgroundColor: toggleBackgroundColor,
          shadowColor: theme.shadow,
        },
      ]}
      onPress={onToggle}
      activeOpacity={0.8}
    >
      {/* Background Track */}
      <View style={styles.track} />
      
      {/* Animated Toggle Circle */}
      <Animated.View
        style={[
          styles.toggle,
          {
            backgroundColor: toggleColor,
            transform: [{ translateX }],
            shadowColor: theme.shadow,
          },
        ]}
      >
        {/* Icon inside toggle circle */}
        <View style={styles.iconWrapper}>
          {isDarkMode ? (
            // Moon Icon
            <View style={styles.moonContainer}>
              <View style={[styles.moon, { backgroundColor: '#2C2C2E' }]} />
              <View style={[styles.moonCrescent, { backgroundColor: toggleColor }]} />
            </View>
          ) : (
            // Sun Icon
            <View style={styles.sunContainer}>
              <View style={[styles.sunCenter, { backgroundColor: '#FF9500' }]} />
              {[0, 45, 90, 135, 180, 225, 270, 315].map((rotation, index) => (
                <View
                  key={index}
                  style={[
                    styles.sunRay,
                    {
                      backgroundColor: '#FF9500',
                      transform: [{ rotate: `${rotation}deg` }],
                    },
                  ]}
                />
              ))}
            </View>
          )}
        </View>
      </Animated.View>
      
      {/* Static Background Icons */}
      <View style={styles.backgroundIcons}>
        {/* Sun background (visible in light mode) */}
        <View style={[styles.backgroundIcon, styles.sunBackground]}>
          <View style={styles.sunContainer}>
            <View style={[
              styles.sunCenter, 
              { 
                backgroundColor: isDarkMode ? '#666' : 'transparent',
                width: 8,
                height: 8,
              }
            ]} />
            {[0, 45, 90, 135].map((rotation, index) => (
              <View
                key={index}
                style={[
                  styles.sunRay,
                  {
                    backgroundColor: isDarkMode ? '#666' : 'transparent',
                    width: 6,
                    height: 1,
                    transform: [{ rotate: `${rotation}deg` }],
                  },
                ]}
              />
            ))}
          </View>
        </View>
        
        {/* Moon background (visible in dark mode) */}
        <View style={[styles.backgroundIcon, styles.moonBackground]}>
          <View style={styles.moonContainer}>
            <View style={[
              styles.moon, 
              { 
                backgroundColor: isDarkMode ? 'transparent' : '#666',
                width: 8,
                height: 8,
              }
            ]} />
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    width: 54,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    position: 'relative',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  track: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: 15,
  },
  toggle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 4,
  },
  iconWrapper: {
    width: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backgroundIcons: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  backgroundIcon: {
    width: 12,
    height: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sunBackground: {
    // Positioned on the left
  },
  moonBackground: {
    // Positioned on the right
  },
  sunContainer: {
    width: 12,
    height: 12,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  sunCenter: {
    width: 6,
    height: 6,
    borderRadius: 3,
    position: 'absolute',
  },
  sunRay: {
    position: 'absolute',
    width: 8,
    height: 1,
    borderRadius: 0.5,
  },
  moonContainer: {
    width: 12,
    height: 12,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  moon: {
    width: 10,
    height: 10,
    borderRadius: 5,
    position: 'relative',
  },
  moonCrescent: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    top: 1,
    left: 2,
  },
});

export default ThemeToggle;