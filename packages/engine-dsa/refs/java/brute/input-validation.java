class Solution {
    public String solve(String text) {
        int lo = 0;
        int hi = text.length() - 1;
        while (lo <= hi && text.charAt(lo) == ' ') lo++;
        while (hi >= lo && text.charAt(hi) == ' ') hi--;
        int i = lo;
        int sign = 1;
        if (i <= hi && (text.charAt(i) == '-' || text.charAt(i) == '+')) {
            sign = text.charAt(i) == '-' ? -1 : 1;
            i++;
        }
        if (i > hi) return "Invalid";
        long value = 0;
        while (i <= hi) {
            int code = text.charAt(i);
            if (code < 48 || code > 57) return "Invalid";
            // Past 1000 the number is already out of range; capping keeps a long text from overflowing.
            value = Math.min(value * 10 + (code - 48), 1000);
            i++;
        }
        value = sign * value;
        if (value < -100 || value > 100) return "Invalid";
        return "Valid";
    }
}
