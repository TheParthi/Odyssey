import java.util.*;

class Solution {
    public boolean solve(String s, String goal) {
        return s.length() == goal.length() && (s + s).contains(goal);
    }
}
