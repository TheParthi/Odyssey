import java.util.*;

class Solution {
    public String solve(String s) {
        String last = "";
        for (int i = 0; i < s.length(); i++) last = String.valueOf(s.charAt(i));
        return last;
    }
}
