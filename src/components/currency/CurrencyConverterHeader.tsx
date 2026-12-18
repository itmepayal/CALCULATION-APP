import React from "react";
import { ScreenHeader } from "@/components/ui/CalcUI";
import { IconButton } from "@/components/ui/Primitives";
import { useAppTheme } from "@/context/ThemeContext";

export function CurrencyConverterHeader({
  from,
  to,
  isPairFavorite,
  onBack,
  onToggleFavorite,
}: {
  from: string;
  to: string;
  isPairFavorite: boolean;
  onBack: () => void;
  onToggleFavorite: () => void;
}) {
  const { accent, theme } = useAppTheme();

  return (
    <ScreenHeader
      title="Currency Converter"
      onBack={onBack}
      rightSlot={
        <IconButton
          icon={isPairFavorite ? "star" : "star-outline"}
          onPress={onToggleFavorite}
          color={isPairFavorite ? accent : theme.textSecondary}
          accessibilityLabel={`${isPairFavorite ? "Remove" : "Add"} ${from} to ${to} pair ${isPairFavorite ? "from" : "to"} favorites`}
        />
      }
    />
  );
}
