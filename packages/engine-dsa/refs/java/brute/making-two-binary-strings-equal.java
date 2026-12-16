class Solution {
    public long solve(String s, String t, int flipCost, int swapCost, int crossCost) {
        long a = 0, b = 0;
        for (int i = 0; i < s.length(); i++) {
            if (s.charAt(i) == '0' && t.charAt(i) == '1') a++;
            else if (s.charAt(i) == '1' && t.charAt(i) == '0') b++;
        }
        long best = Long.MAX_VALUE;
        for (long k = 0; k <= Math.min(a, b); k++) {
            long same = (a - k) / 2 + (b - k) / 2;
            for (long m = 0; m <= same; m++) {
                long cost = k * swapCost + m * ((long) swapCost + crossCost) + (a + b - 2 * k - 2 * m) * flipCost;
                if (cost < best) best = cost;
            }
        }
        return best;
    }
}
