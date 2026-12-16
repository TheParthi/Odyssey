import java.util.*;

class Solution {
    public int solve(String s) {
        long total = 0, num = 0;
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c >= '0' && c <= '9') num = num * 10 + (c - '0');
            else { total += num; num = 0; }
        }
        return (int) (total + num);
    }
}
