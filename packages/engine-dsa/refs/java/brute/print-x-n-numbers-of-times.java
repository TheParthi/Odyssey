import java.util.*;

class Solution {
    public String solve(int x, int n) {
        String line = "";
        for (int k = 0; k < n; k++) {
            if (k > 0) line += " ";
            line += String.valueOf(x);
        }
        return line;
    }
}
