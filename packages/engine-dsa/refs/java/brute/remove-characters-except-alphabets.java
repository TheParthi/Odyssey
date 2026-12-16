import java.util.*;

class Solution {
    public String solve(String str) {
        String letters = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < str.length(); i++) {
            if (letters.indexOf(str.charAt(i)) >= 0) out.append(str.charAt(i));
        }
        return out.toString();
    }
}
