import java.util.*;

class Solution {
    public boolean solve(String s) {
        int n = s.length();
        for (int size = 1; size < n; size++) {
            if (n % size != 0) continue;
            if (s.substring(0, size).repeat(n / size).equals(s)) return true;
        }
        return false;
    }
}
