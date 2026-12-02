// ドメインサービス: ShiftEventClassifier
// カレンダーの予定が「このアプリが登録したシフト」かどうかを判定する（完全一致）

function isShiftEvent(event, shiftNames) {
  return shiftNames.indexOf(event.summary) !== -1;
}
