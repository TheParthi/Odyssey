class Solution {
    public int solve(int[] a, String s) {
        int n = s.length(), count = 0;
        for (int v = 1; v <= n; v++) {
            int balance = 0;
            for (int u = v; u <= n; u++) {
                int x = u;
                while (x > v) x = a[x - 2];
                if (x == v) balance += s.charAt(u - 1) == 'W' ? 1 : -1;
            }
            if (balance == 0) count++;
        }
        return count;
    }
}
