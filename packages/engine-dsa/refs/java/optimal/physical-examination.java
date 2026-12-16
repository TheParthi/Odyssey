class Solution {
    public int solve(int[] h1, int[] h2) {
        int top = 0, bottom = 0;
        for (int i = 0; i < h1.length; i++) {
            int nt = Math.max(top, bottom + h1[i]);
            int nb = Math.max(bottom, top + h2[i]);
            top = nt;
            bottom = nb;
        }
        return Math.max(top, bottom);
    }
}
