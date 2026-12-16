class Solution {
    public String solve(String n) {
        long value = Long.parseLong(n.trim());
        for (int len = 63 - Long.numberOfLeadingZeros(value) + 1; len >= 3; len--) {
            long lo = 2, hi = value - 1;
            while (lo <= hi) {
                long mid = lo + (hi - lo) / 2;
                long sum = 0;
                for (int t = 0; t < len && sum <= value; t++) {
                    if (sum > (value - 1) / mid) { sum = value + 1; break; }
                    sum = sum * mid + 1;
                }
                if (sum == value) return String.valueOf(mid);
                if (sum < value) lo = mid + 1; else hi = mid - 1;
            }
        }
        return String.valueOf(value - 1);
    }
}
