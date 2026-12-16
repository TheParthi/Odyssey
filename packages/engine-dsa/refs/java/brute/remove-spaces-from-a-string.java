import java.util.*;

class Solution {
    public String solve(String str) {
        String s = str;
        int at = s.indexOf(' ');
        while (at != -1) {
            s = s.substring(0, at) + s.substring(at + 1);
            at = s.indexOf(' ');
        }
        return s;
    }
}
