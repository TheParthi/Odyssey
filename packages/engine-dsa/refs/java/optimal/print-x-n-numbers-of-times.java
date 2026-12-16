import java.util.*;

class Solution {
    public String solve(int x, int n) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < n; i++) {
            if (i > 0) sb.append(' ');
            sb.append(x);
        }
        return sb.toString();
    }
}
