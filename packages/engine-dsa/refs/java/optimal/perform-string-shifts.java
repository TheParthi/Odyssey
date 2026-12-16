import java.util.*;

class Solution {
    public String solve(String s, int[][] shift) {
        long net = 0;
        for (int[] sh : shift) net += sh[0] == 1 ? sh[1] : -sh[1];
        int n = s.length();
        if (n == 0) return s;
        int r = (int) (((net % n) + n) % n);
        return s.substring(n - r) + s.substring(0, n - r);
    }
}
