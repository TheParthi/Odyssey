import java.util.*;

class Solution {
    public String solve(String s) {
        int end = s.length() - 1;
        while (end >= 0 && (s.charAt(end) - '0') % 2 == 0) end--;
        int start = 0;
        while (start <= end && s.charAt(start) == '0') start++;
        return s.substring(start, end + 1);
    }
}
