import java.util.*;

class Solution {
    public boolean solve(String ch) {
        int mask = (1 << 0) | (1 << 4) | (1 << 8) | (1 << 14) | (1 << 20);
        int idx = (ch.charAt(0) | 32) - 97;
        if (idx < 0 || idx >= 32) return false;
        return ((mask >> idx) & 1) == 1;
    }
}
