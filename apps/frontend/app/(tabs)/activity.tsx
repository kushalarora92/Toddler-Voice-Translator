import { useEffect, useState, useCallback } from 'react';
import { ScrollView, RefreshControl } from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import Animated, { FadeInDown } from 'react-native-reanimated';
import {
  Box,
  VStack,
  HStack,
  Heading,
  Text,
} from '@gluestack-ui/themed';
import { useFirebaseFunctions } from '@/hooks/useFirebaseFunctions';
import { useScreenTracking } from '@/hooks/useAnalytics';
import { EmptyState } from '@/components/EmptyState';
import { StatusChip } from '@/components/StatusChip';
import { ConfidenceMeter } from '@/components/ConfidenceMeter';
import { RecognitionEvent } from '@my-app/types';

export default function ActivityScreen() {
  const [events, setEvents] = useState<RecognitionEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const { getRecognitionEvents } = useFirebaseFunctions();

  useScreenTracking('Activity');

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getRecognitionEvents(50);
      setEvents(data);
    } catch (error) {
      console.error('Error loading events:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, []);

  // Group events by date
  const groupedEvents: { [key: string]: RecognitionEvent[] } = {};
  events.forEach(event => {
    const date = event.createdAt?.toDate?.()
      ? event.createdAt.toDate().toLocaleDateString()
      : 'Recent';
    if (!groupedEvents[date]) groupedEvents[date] = [];
    groupedEvents[date].push(event);
  });

  return (
    <ScrollView
      style={{ flex: 1 }}
      refreshControl={
        <RefreshControl refreshing={loading} onRefresh={loadEvents} />
      }
    >
      <Box p="$5" pb="$10">
        <VStack space="lg">
          {/* Header */}
          <Animated.View entering={FadeInDown.duration(400)}>
            <VStack space="xs">
              <Heading size="xl" color="$textLight900" $dark-color="$textDark50">
                Activity Log
              </Heading>
              <Text size="sm" color="$textLight500" $dark-color="$textDark400">
                Recognition attempts and action results
              </Text>
            </VStack>
          </Animated.View>

          {events.length === 0 ? (
            <Animated.View entering={FadeInDown.duration(400).delay(200)}>
              <EmptyState
                icon="history"
                title="No Activity Yet"
                description="When your child uses voice commands, you'll see recognition attempts and results here."
                iconColor="#6C5CE7"
              />
            </Animated.View>
          ) : (
            <VStack space="md">
              {/* Stats Bar */}
              <Animated.View entering={FadeInDown.duration(400).delay(100)}>
                <HStack space="sm">
                  <Box
                    flex={1}
                    bg="#D1FAE520"
                    borderRadius="$xl"
                    p="$3"
                    alignItems="center"
                  >
                    <Text size="lg" fontWeight="$bold" color="#00B894">
                      {events.filter(e => e.status === 'matched' || e.status === 'action_succeeded').length}
                    </Text>
                    <Text size="2xs" color="#00B894">Successful</Text>
                  </Box>
                  <Box
                    flex={1}
                    bg="#FEF3C720"
                    borderRadius="$xl"
                    p="$3"
                    alignItems="center"
                  >
                    <Text size="lg" fontWeight="$bold" color="#E17055">
                      {events.filter(e => e.status === 'low_confidence').length}
                    </Text>
                    <Text size="2xs" color="#E17055">Low Conf.</Text>
                  </Box>
                  <Box
                    flex={1}
                    bg="#FEE2E220"
                    borderRadius="$xl"
                    p="$3"
                    alignItems="center"
                  >
                    <Text size="lg" fontWeight="$bold" color="#D63031">
                      {events.filter(e => e.status === 'no_match' || e.status === 'action_failed').length}
                    </Text>
                    <Text size="2xs" color="#D63031">Failed</Text>
                  </Box>
                </HStack>
              </Animated.View>

              {/* Events List */}
              {events.map((event, index) => (
                <Animated.View
                  key={event.eventId || index}
                  entering={FadeInDown.duration(300).delay(150 + index * 40)}
                >
                  <Box
                    bg="$backgroundLight0"
                    $dark-bg="$backgroundDark800"
                    borderRadius="$xl"
                    p="$4"
                    borderWidth={1}
                    borderColor="$borderLight200"
                    $dark-borderColor="$borderDark700"
                  >
                    <VStack space="sm">
                      <HStack justifyContent="space-between" alignItems="center">
                        <HStack space="sm" alignItems="center" flex={1}>
                          <FontAwesome
                            name={
                              event.status === 'matched' || event.status === 'action_succeeded'
                                ? 'check-circle'
                                : event.status === 'low_confidence'
                                  ? 'exclamation-circle'
                                  : 'times-circle'
                            }
                            size={18}
                            color={
                              event.status === 'matched' || event.status === 'action_succeeded'
                                ? '#00B894'
                                : event.status === 'low_confidence'
                                  ? '#E17055'
                                  : '#D63031'
                            }
                          />
                          <VStack flex={1}>
                            <Text size="sm" fontWeight="$bold" color="$textLight900" $dark-color="$textDark50">
                              {event.predictedCommandLabel || 'No match found'}
                            </Text>
                            <Text size="xs" color="$textLight400">
                              {event.inputSource === 'test' ? 'Manual test' : 'Live recognition'}
                            </Text>
                          </VStack>
                        </HStack>
                        <StatusChip status={event.status} size="sm" />
                      </HStack>

                      {/* Confidence */}
                      <ConfidenceMeter score={event.confidenceScore || 0} size="sm" />

                      {/* Ranked matches */}
                      {event.rankedMatches && event.rankedMatches.length > 1 && (
                        <VStack space="xs" mt="$1">
                          <Text size="2xs" color="$textLight400" fontWeight="$bold">
                            Other matches:
                          </Text>
                          {event.rankedMatches.slice(1, 3).map((match, i) => (
                            <HStack key={i} justifyContent="space-between">
                              <Text size="2xs" color="$textLight400">
                                {match.commandLabel}
                              </Text>
                              <Text size="2xs" color="$textLight400">
                                {Math.round(match.score * 100)}%
                              </Text>
                            </HStack>
                          ))}
                        </VStack>
                      )}
                    </VStack>
                  </Box>
                </Animated.View>
              ))}
            </VStack>
          )}
        </VStack>
      </Box>
    </ScrollView>
  );
}
