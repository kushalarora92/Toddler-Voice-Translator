import React from 'react';
import { Box, HStack, Text } from '@gluestack-ui/themed';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { RecognitionStatus } from '@my-app/types';

interface StatusChipProps {
  status: RecognitionStatus | string;
  size?: 'sm' | 'md';
}

const STATUS_CONFIG: Record<string, { bg: string; color: string; icon: any; label: string }> = {
  matched: { bg: '#D1FAE5', color: '#065F46', icon: 'check-circle', label: 'Matched' },
  action_succeeded: { bg: '#D1FAE5', color: '#065F46', icon: 'check', label: 'Success' },
  low_confidence: { bg: '#FEF3C7', color: '#92400E', icon: 'exclamation-circle', label: 'Low Conf.' },
  no_match: { bg: '#FEE2E2', color: '#991B1B', icon: 'times-circle', label: 'No Match' },
  action_failed: { bg: '#FEE2E2', color: '#991B1B', icon: 'exclamation-triangle', label: 'Failed' },
  pending: { bg: '#E0E7FF', color: '#3730A3', icon: 'clock-o', label: 'Pending' },
  success: { bg: '#D1FAE5', color: '#065F46', icon: 'check', label: 'Success' },
  failed: { bg: '#FEE2E2', color: '#991B1B', icon: 'times', label: 'Failed' },
  skipped: { bg: '#F3F4F6', color: '#6B7280', icon: 'minus-circle', label: 'Skipped' },
};

export function StatusChip({ status, size = 'sm' }: StatusChipProps) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.pending;

  return (
    <Box
      bg={config.bg}
      px={size === 'sm' ? '$2' : '$3'}
      py={size === 'sm' ? '$0.5' : '$1'}
      borderRadius="$full"
    >
      <HStack space="xs" alignItems="center">
        <FontAwesome name={config.icon} size={size === 'sm' ? 10 : 12} color={config.color} />
        <Text
          fontSize={size === 'sm' ? 10 : 12}
          color={config.color}
          fontWeight="$bold"
        >
          {config.label}
        </Text>
      </HStack>
    </Box>
  );
}

export default StatusChip;
