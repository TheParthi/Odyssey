import java.util.*;

class Solution {
    public String solve(String ch) {
        int code = ch.charAt(0);
        if (code >= 65 && code <= 90) return "Uppercase";
        if (code >= 97 && code <= 122) return "Lowercase";
        if (code >= 48 && code <= 57) return "Digit";
        return "Special Character";
    }
}
