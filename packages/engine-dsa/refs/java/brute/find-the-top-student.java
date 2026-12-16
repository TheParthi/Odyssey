import java.util.*;

class Solution {
    public Result solve(Student[] students) {
        double highest = -1;
        for (int i = 0; i < students.length; i++) highest = Math.max(highest, students[i].marks);
        for (int j = 0; j < students.length; j++) {
            if (students[j].marks == highest) return new Result(students[j].name, students[j].marks);
        }
        return null;
    }
}
