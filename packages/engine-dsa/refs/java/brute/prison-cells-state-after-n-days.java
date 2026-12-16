class Solution {
    public int[] solve(int[] cells, int n) {
        int[] cur = cells.clone();
        for (int day = 1; day <= n; day++) {
            int[] next = new int[8];
            for (int i = 1; i < 7; i++) next[i] = cur[i - 1] == cur[i + 1] ? 1 : 0;
            cur = next;
        }
        return cur;
    }
}
