import type { ReactNode } from "react";
import type { ViewProps } from "react-native";
import { Stack, Text } from "./Typography.js";
import { ContinuumTitle } from "./TitleMotion.js";

export interface PageHeaderProps extends Omit<ViewProps, "children"> {
  heading: string;
  context?: string;
  description?: string;
  actions?: ReactNode;
}
export function PageHeader({
  heading,
  context,
  description,
  actions,
  ...props
}: PageHeaderProps) {
  return (
    <Stack gap="tight" {...props}>
      {context && (
        <Text
          variant="caption"
          tone="accentText"
          style={{ fontWeight: "600", letterSpacing: 1.6 }}
        >
          {context}
        </Text>
      )}
      <ContinuumTitle accessibilityRole="header" variant="display">
        {heading}
      </ContinuumTitle>
      {description && <Text variant="lead">{description}</Text>}
      {actions}
    </Stack>
  );
}
