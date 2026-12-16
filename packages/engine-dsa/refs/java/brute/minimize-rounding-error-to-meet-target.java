class Solution {
    public String solve(String[] prices, int target) {
        int n = prices.length;
        long[] milli = new long[n];
        for (int i = 0; i < n; i++) milli[i] = Math.round(Double.parseDouble(prices[i]) * 1000);
        long best = -1;
        for (int mask = 0; mask < (1 << n); mask++) {
            long sum = 0, error = 0;
            for (int b = 0; b < n; b++) {
                long fl = Math.floorDiv(milli[b], 1000L);
                long ce = fl + (Math.floorMod(milli[b], 1000L) != 0 ? 1 : 0);
                if (((mask >> b) & 1) != 0) { sum += ce; error += ce * 1000 - milli[b]; }
                else { sum += fl; error += milli[b] - fl * 1000; }
            }
            if (sum == target && (best == -1 || error < best)) best = error;
        }
        if (best == -1) return "-1";
        return String.format("%d.%03d", best / 1000, best % 1000);
    }
}
