class Solution {
    private int[] cur, arr2, updates;

    public boolean solve(int[] arr1, int[] arr2, int[] updates) {
        cur = arr1.clone();
        this.arr2 = arr2;
        this.updates = updates;
        return tryFrom(0);
    }

    private boolean tryFrom(int j) {
        if (j == updates.length) {
            for (int i = 0; i < cur.length; i++) if (cur[i] != arr2[i]) return false;
            return true;
        }
        for (int c = 0; c < cur.length; c++) {
            int old = cur[c];
            cur[c] = updates[j];
            boolean ok = tryFrom(j + 1);
            cur[c] = old;
            if (ok) return true;
        }
        return false;
    }
}
