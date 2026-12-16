import java.util.*;

class Solution {
    public String solve(String ch) {
        int code = ch.charAt(0);
        if (code >= 97 && code <= 122) return String.valueOf((char) (code - 32));
        if (code >= 65 && code <= 90) return String.valueOf((char) (code + 32));
        return ch;
    }
}
