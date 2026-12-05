import type { UIMessages } from '../provider/messages';

/** Complete opt-in Vietnamese translation of library-owned UI strings. */
export const viVN = {
  datePicker: {
    selectDate: 'Chọn ngày', enterDate: 'Nhập ngày', selectDates: 'Chọn ngày', enterDates: 'Nhập khoảng ngày',
    noSelection: 'Chưa chọn ngày', inputMode: 'Chuyển sang nhập văn bản', calendarMode: 'Chuyển sang lịch',
    chooseYear: 'Chọn năm', previousMonth: 'Tháng trước', nextMonth: 'Tháng sau',
    calendar: 'Lịch chọn ngày', rangeCalendar: 'Lịch chọn khoảng ngày', date: 'Ngày',
    range: 'Khoảng ngày', start: 'Ngày bắt đầu', end: 'Ngày kết thúc',
    invalidRange: 'Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.',
  },
  timePicker: {
    selectField: 'Giờ hoặc phút', hour: 'Giờ', minute: 'Phút', hourDial: 'Vòng chọn giờ',
    minuteDial: 'Vòng chọn phút', period: 'SA hoặc CH',
  },
  navigation: {
    primary: 'Điều hướng chính', menu: 'Trình đơn điều hướng',
    panels: 'Các bảng điều hướng', tabs: 'Các thẻ',
  },
  common: {
    moreActions: 'Thêm thao tác', moreOptions: 'Thêm lựa chọn', toggleOptions: 'Đổi lựa chọn',
    options: 'Lựa chọn', search: 'Tìm kiếm', showPassword: 'Hiện mật khẩu',
    hidePassword: 'Ẩn mật khẩu',
  },
  dialog: {
    confirm: 'Xác nhận', cancel: 'Hủy', close: 'Đóng hộp thoại', save: 'Lưu',
    selectDate: 'Chọn ngày', selectDates: 'Chọn khoảng ngày', selectTime: 'Chọn giờ',
    switchToInput: 'Chuyển sang nhập số', switchToPicker: 'Chuyển sang chọn giờ',
  },
  snackbar: { dismiss: 'Đóng thông báo' },
  list: { reorderLabel: 'Danh sách có thể sắp xếp lại' },
  bottomSheet: {
    label: 'Bảng dưới', expand: 'Mở rộng bảng dưới', collapse: 'Thu gọn bảng dưới',
    dismiss: 'Đóng bảng dưới', dragHandle: 'Tay nắm kéo bảng dưới', show: 'Hiện bảng dưới',
  },
  paneExpansion: {
    proportionAnchor: (percent: number) => `${percent} phần trăm`,
    startOffsetAnchor: (offset: number) => `Cách đầu ${offset} dp`,
    endOffsetAnchor: (offset: number) => `Cách cuối ${offset} dp`,
    currentSplit: (anchor: string) => `Tỷ lệ chia hiện tại: ${anchor}`,
    changeSplit: (anchor: string) => `Đổi tỷ lệ chia thành ${anchor}`,
  },
  paneResize: {
    expandedState: 'đã mở rộng', collapsedState: 'đã thu gọn',
    partiallyExpandedState: 'mở rộng một phần', expandAction: 'mở rộng',
    collapseAction: 'thu gọn', partiallyExpandAction: 'mở rộng một phần',
    describe: (state: string, action: string) => `${state}. ${action}`,
  },
  layout: {
    primaryPane: 'Bảng chính', secondaryPane: 'Bảng phụ', tertiaryPane: 'Bảng thứ ba',
    expansionHandle: 'Tay nắm mở rộng bảng',
  },
} satisfies UIMessages;
