class Solution {
    public int solve(int[] marks, int k) {
        int n = marks.length;
        int best = 0;
        for (int x = 1; x <= n; x++) {
            int count = 0;
            for (int j = 0; j < n; j++) if (marks[j] >= x * k) count += 1;
            if (count >= x) best = x;
        }
        return best;
    }
}
