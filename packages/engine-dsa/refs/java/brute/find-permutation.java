class Solution {
    String s; int n; int[] perm; boolean[] used;
    boolean place(int pos) {
        if (pos == n) return true;
        for (int v = 1; v <= n; v++) {
            if (used[v]) continue;
            if (pos > 0 && s.charAt(pos - 1) == 'I' && perm[pos - 1] > v) continue;
            if (pos > 0 && s.charAt(pos - 1) == 'D' && perm[pos - 1] < v) continue;
            used[v] = true; perm[pos] = v;
            if (place(pos + 1)) return true;
            used[v] = false;
        }
        return false;
    }
    public int[] solve(String s) {
        this.s = s; n = s.length() + 1; perm = new int[n]; used = new boolean[n + 1];
        place(0);
        return perm;
    }
}
