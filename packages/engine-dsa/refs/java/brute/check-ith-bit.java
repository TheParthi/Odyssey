import java.util.*;

class Solution {
    public boolean solve(int n, int i) {
        String bin = Long.toString(n, 2);
        int pos = bin.length() - 1 - i;
        if (pos < 0) return false;
        return bin.charAt(pos) == '1';
    }
}
