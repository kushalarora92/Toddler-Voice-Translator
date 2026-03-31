import React from 'react';
import { Box, VStack, Text, Heading, Button, ButtonText } from '@gluestack-ui/themed';
import FontAwesome from '@expo/vector-icons/FontAwesome';

interface EmptyStateProps {
  icon: React.ComponentProps<typeof FontAwesome>['name'];
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  iconColor?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  iconColor = '#94A3B8',
}: EmptyStateProps) {
  return (
    <Box
      bg="$backgroundLight50"
      $dark-bg="$backgroundDark900"
      borderRadius="$2xl"
      p="$8"
      alignItems="center"
      borderWidth={1}
      borderColor="$borderLight100"
      $dark-borderColor="$borderDark800"
      borderStyle="dashed"
    >
      <VStack space="md" alignItems="center">
        <Box
          width={72}
          height={72}
          borderRadius="$full"
          justifyContent="center"
          alignItems="center"
          bg="$backgroundLight100"
          $dark-bg="$backgroundDark800"
        >
          <FontAwesome name={icon} size={32} color={iconColor} />
        </Box>
        <Heading size="md" textAlign="center" color="$textLight700" $dark-color="$textDark300">
          {title}
        </Heading>
        <Text size="sm" textAlign="center" color="$textLight500" $dark-color="$textDark400" maxWidth={280}>
          {description}
        </Text>
        {actionLabel && onAction && (
          <Button
            size="md"
            action="primary"
            borderRadius="$full"
            onPress={onAction}
            mt="$2"
          >
            <ButtonText>{actionLabel}</ButtonText>
          </Button>
        )}
      </VStack>
    </Box>
  );
}

export default EmptyState;
