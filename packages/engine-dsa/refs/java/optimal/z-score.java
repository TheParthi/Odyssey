class Solution {
    public int solve(int[] marks, int k) {
        int n = marks.length;
        int[] bucket = new int[n + 1];
        for (int m : marks) bucket[Math.min(n, m / k)]++;
        int atLeast = 0;
        for (int x = n; x >= 1; x--) {
            atLeast += bucket[x];
            if (atLeast >= x) return x;
        }
        return 0;
    }
}
