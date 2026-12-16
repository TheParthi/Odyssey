import java.util.*;

class Solution {
    public String solve(int N) {
        StringBuilder sb = new StringBuilder();
        for (int i = 1; i <= N; i++) {
            if (i > 1) sb.append(' ');
            sb.append(i);
        }
        return sb.toString();
    }
}
