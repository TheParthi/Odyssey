import java.util.*;

class Solution {
    public int solve(String s) {
        if (s.length() % 2 == 1) return -1;
        int open = 0, flips = 0;
        for (int i = 0; i < s.length(); i++) {
            if (s.charAt(i) == '(') open++;
            else if (open > 0) open--;
            else {
                flips++;
                open = 1;
            }
        }
        return flips + open / 2;
    }
}
