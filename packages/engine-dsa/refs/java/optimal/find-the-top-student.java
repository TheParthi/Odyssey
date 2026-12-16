import java.util.*;

class Solution {
    public Result solve(Student[] students) {
        Student best = students[0];
        for (int i = 1; i < students.length; i++) if (students[i].marks > best.marks) best = students[i];
        return new Result(best.name, best.marks);
    }
}
