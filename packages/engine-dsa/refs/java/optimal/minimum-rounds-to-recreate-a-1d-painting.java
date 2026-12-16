class Solution {
    public int solve(int[] colors) {
        int n = colors.length;
        int[] first = new int[n + 1], last = new int[n + 1];
        java.util.Arrays.fill(first, -1);
        java.util.Arrays.fill(last, -1);
        for (int i = 0; i < n; i++) {
            if (first[colors[i]] == -1) first[colors[i]] = i;
            last[colors[i]] = i;
        }
        int[] open = new int[n];
        int top = 0, best = 0;
        for (int i = 0; i < n; i++) {
            int c = colors[i];
            if (c == 0) {
                if (top > 0) return -1;
                continue;
            }
            if (first[c] == i) {
                open[top++] = c;
                best = Math.max(best, top);
            } else if (top == 0 || open[top - 1] != c) {
                return -1;
            }
            if (last[c] == i) top--;
        }
        return best;
    }
}
