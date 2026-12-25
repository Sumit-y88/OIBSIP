function formatPaiseToRupees(paise) {
  const amount = Number(paise) || 0;
  return `₹${(amount / 100).toFixed(2)}`;
}

function computeGstPaise(subtotalPaise, gstRate) {
  return Math.round(subtotalPaise * gstRate);
}

module.exports = {
  formatPaiseToRupees,
  computeGstPaise,
};
