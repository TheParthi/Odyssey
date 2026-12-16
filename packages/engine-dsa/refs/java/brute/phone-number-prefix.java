import java.util.*;

class Solution {
    public boolean solve(String[] numbers) {
        for (int i = 0; i < numbers.length; i++)
            for (int j = 0; j < numbers.length; j++)
                if (i != j && numbers[j].startsWith(numbers[i])) return false;
        return true;
    }
}
