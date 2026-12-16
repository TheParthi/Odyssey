import java.util.*;

class Solution {
    public boolean solve(String s) {
        StringBuilder rev = new StringBuilder();
        for (int k = s.length() - 1; k >= 0; k--) rev.append(s.charAt(k));
        return rev.toString().equals(s);
    }
}
