class Solution {
    public int solve(int n, int[] p) {
        int best = 0;
        for (int i = 1; i <= n; i++) {
            int chain = 1, at = i;
            while (p[at - 1] != -1) { at = p[at - 1]; chain++; }
            if (chain > best) best = chain;
        }
        return best;
    }
}
