class Solution {
    public int solve(int[] flowers, int k) {
        int n = flowers.length;
        int[] days = new int[n + 1];
        for (int d = 1; d <= n; d++) days[flowers[d - 1]] = d;
        int best = Integer.MAX_VALUE, left = 1, right = k + 2, i = 2;
        while (right <= n) {
            if (i == right) {
                best = Math.min(best, Math.max(days[left], days[right]));
                left = right; right = left + k + 1; i = left + 1;
            } else if (days[i] < Math.max(days[left], days[right])) {
                left = i; right = left + k + 1; i = left + 1;
            } else i++;
        }
        return best == Integer.MAX_VALUE ? -1 : best;
    }
}
