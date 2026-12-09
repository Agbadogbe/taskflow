/** Thème Ant Design de TaskFlow : bleu encre sobre, surfaces claires, rayons modérés. */
export const theme = {
  token: {
    colorPrimary: '#2f4fb5',
    colorLink: '#2f4fb5',
    colorSuccess: '#2e8b57',
    colorWarning: '#c77700',
    colorError: '#c8382f',
    colorBgLayout: '#f4f5f7',
    borderRadius: 8,
    fontFamily:
      "Inter, 'Segoe UI', system-ui, -apple-system, Roboto, 'Helvetica Neue', Arial, sans-serif",
  },
  components: {
    Layout: { headerBg: '#ffffff', siderBg: '#ffffff', headerPadding: '0 24px', headerHeight: 60 },
    Menu: { itemBorderRadius: 6, itemSelectedBg: '#eef1fb', activeBarBorderWidth: 0 },
    Card: { headerFontSize: 15 },
    Table: { headerBg: '#fafbfc' },
  },
};
