import java.util.*;

class Solution {
    public boolean solve(String s) {
        StringBuilder back = new StringBuilder();
        for (int i = s.length() - 1; i >= 0; i--) back.append(s.charAt(i));
        return back.toString().equals(s);
    }
}
