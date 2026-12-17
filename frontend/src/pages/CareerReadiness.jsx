import { useEffect, useState } from "react";
import {
  getLearningRoadmap,
  getLearningProgress,
} from "../api/learningApi";
import "./CareerReadiness.css";

function CareerReadiness({ dashboard, onGoToLearning }) {
  const [learningRoadmap, setLearningRoadmap] = useState([]);
  const [learningProgress, setLearningProgress] = useState({});

    useEffect(() => {
  let isMounted = true;

  const loadLearningData = async () => {
    try {
      const [roadmapResponse, progressResponse] =
        await Promise.all([
          getLearningRoadmap(),
          getLearningProgress(),
        ]);

      if (!isMounted) return;

      const roadmapData = roadmapResponse.data;

      setLearningRoadmap(
        Array.isArray(roadmapData)
          ? roadmapData
          : Array.isArray(roadmapData?.results)
          ? roadmapData.results
          : Array.isArray(roadmapData?.roadmap)
          ? roadmapData.roadmap
          : Array.isArray(roadmapData?.data)
          ? roadmapData.data
          : []
      );

      const savedProgress = {};

      (progressResponse.data ?? []).forEach((item) => {
        savedProgress[item.resource] = Number(
          item.progress_percentage || 0
        );
      });

      setLearningProgress(savedProgress);
    } catch (error) {
      if (isMounted) {
        console.error(
          "Failed to load learning progress:",
          error
        );
      }
    }
  };

  loadLearningData();

  return () => {
    isMounted = false;
  };
}, []);
  const user = dashboard?.user ?? {};
  const readinessData = dashboard?.readiness ?? {};
  const skills = dashboard?.skills ?? {};

  const matchedSkills = skills.matched ?? [];
  const missingSkills = skills.missing ?? [];
  const totalTrackedSkills =
  matchedSkills.length + missingSkills.length;

const matchedPercentage =
  totalTrackedSkills > 0
    ? Math.round(
        (matchedSkills.length / totalTrackedSkills) * 100
      )
    : 0;

const missingPercentage =
  totalTrackedSkills > 0
    ? 100 - matchedPercentage
    : 0;

  const readiness = Math.min(
    100,
    Math.max(
      0,
      Number(readinessData.readiness_percentage) || 0
    )
  );

  
const getSkillPriority = (skill) => {
  const priorities = {
    Excel: {
      level: "High",
      reason: "Important for data cleaning, reporting and analysis.",
      order: 1,
    },
    Pandas: {
      level: "High",
      reason: "Essential for data manipulation and analysis using Python.",
      order: 2,
    },
    "Power BI": {
      level: "Medium",
      reason: "Useful for creating interactive business dashboards.",
      order: 3,
    },
    NumPy: {
      level: "Medium",
      reason: "Helps with numerical computing and data operations.",
      order: 4,
    },
  };

  return priorities[skill] ?? {
    level: "Medium",
    reason: `Build practical knowledge of ${skill}.`,
    order: 5,
  };
};

const nextSteps = missingSkills
  .map((skill) => {
    const skillRoadmap = learningRoadmap.find(
      (item) =>
        item.skill_name?.toLowerCase() === skill.toLowerCase()
    );

    const resources = skillRoadmap?.resources ?? [];
    const totalResources = resources.length;

    const totalProgress = resources.reduce(
      (total, resource) =>
        total +
        Math.min(
          100,
          Math.max(
            0,
            learningProgress[resource.resource_id] || 0
          )
        ),
      0
    );

    const progressPercentage =
      totalResources > 0
        ? Math.round(totalProgress / totalResources)
        : 0;

    const completedResources = resources.filter(
      (resource) =>
        (learningProgress[resource.resource_id] || 0) >= 100
    ).length;

    const status =
      totalResources > 0 &&
      completedResources === totalResources
        ? "Completed"
        : progressPercentage > 0
        ? "In progress"
        : "Not started";

    const priority = getSkillPriority(skill);

    return {
      skill,
      description: priority.reason,
      priority: priority.level,
      priorityOrder: priority.order,
      progressPercentage,
      completedResources,
      totalResources,
      status,
    };
  })
  .sort((a, b) => a.priorityOrder - b.priorityOrder);

  return (
    <div className="readiness-page">
      <section className="readiness-hero">
        <span className="readiness-eyebrow">
          YOUR PERSONAL CAREER PLAN
        </span>

        <h2>Career Readiness</h2>

        <p>
          Track how your current skills match the requirements
          for your target role.
        </p>

        <div className="readiness-role">
          Target role: <strong>{user.target_role || "Not selected"}</strong>
        </div>
      </section>

      <section className="readiness-overview">
        <article className="readiness-score-card">
          <div
            className="readiness-score-ring"
            style={{
              background: `conic-gradient(#7058e8 ${readiness}%, #e9e7f5 ${readiness}% 100%)`,
            }}
          >
            <div className="readiness-score-inner">
              <strong>{readiness}%</strong>
              <span>Ready</span>
            </div>
          </div>

          <div>
            <h3>Your readiness score</h3>
            <p>
              {readiness >= 80
                ? "Excellent progress! Keep strengthening your skills."
                : readiness >= 50
                ? "You're making progress. Focus on your remaining skill gaps."
                : "Start with your missing skills and build your foundation step by step."}
            </p>
          </div>
        </article>

        <article className="readiness-stat-card matched-stat">
          <span>✓</span>
          <p>Matched skills</p>
          <strong>{matchedSkills.length}</strong>
          <small>Skills you already have</small>
        </article>

        <article className="readiness-stat-card missing-stat">
          <span>↗</span>
          <p>Skills to develop</p>
          <strong>{missingSkills.length}</strong>
          <small>Skills required for your role</small>
        </article>

        <article className="readiness-stat-card required-stat">
          <span>◎</span>
          <p>Required skills</p>
          <strong>
            {Number(readinessData.total_required_skills) || 0}
          </strong>
          <small>Skills tracked for your target role</small>
        </article>
      </section>

      <section className="readiness-panel">
        <div className="readiness-section-heading">
          <div>
            <h3>Your skill match</h3>
            <p>See which skills are already in your profile.</p>
          </div>
        </div>

        {matchedSkills.length === 0 ? (
          <p className="readiness-empty">
            No matching skills yet. Add your existing skills
            from My Skills to update your readiness score.
          </p>
        ) : (
          <div className="readiness-skill-list">
            {matchedSkills.map((skill) => (
              <div className="readiness-skill-item" key={skill}>
                <span className="readiness-skill-check">✓</span>
                <strong>{skill}</strong>
                <span className="readiness-status matched-label">
                  Matched
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="readiness-panel">
        <div className="readiness-section-heading">
          <div>
            <h3>Skills to develop</h3>
            <p>Prioritize these areas to improve your readiness.</p>
          </div>
          <span className="readiness-count">
            {missingSkills.length} remaining
          </span>
        </div>

        {missingSkills.length === 0 ? (
          <p className="readiness-empty">
            Great work! Your current skills cover all the required
            skills tracked for this role.
          </p>
        ) : (
          <div className="readiness-skill-list">
            {nextSteps.map((step) => (
              <div className="readiness-missing-item" key={step.skill}>
                <div className="missing-skill-icon">↗</div>

                <div className="missing-skill-content">
                  <div className="missing-skill-title">
                      <strong>{step.skill}</strong>

                      <span className={`priority-label ${step.priority.toLowerCase()}`}>
                        {step.priority} Priority
                      </span>
                    </div>

                    <p>{step.description}</p>

                  <div className="skill-learning-progress">
                    <div className="skill-learning-progress-label">
                      <span>
                        {step.completedResources} of {step.totalResources} resources completed
                      </span>
                      <strong>{step.progressPercentage}%</strong>
                    </div>

                    <div
                      className="skill-learning-track"
                      role="progressbar"
                      aria-label={`${step.skill} learning progress`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={step.progressPercentage}
                    >
                      <div
                        className="skill-learning-fill"
                        style={{
                          width: `${step.progressPercentage}%`,
                        }}
                      />
                    </div>

                    <span className="skill-learning-status">
                      {step.status}
                    </span>
                  </div>
                </div>

                <div className="missing-skill-actions">
                  <span className="readiness-status missing-label">
                    To learn
                  </span>

                  <button
                    type="button"
                    className="readiness-learn-button"
                    onClick={() => onGoToLearning(step.skill)}
                  >
                    Start learning →
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="readiness-panel">
          <div className="readiness-section-heading">
            <div>
              <h3>Skill Coverage Analysis</h3>
              <p>
                Understand how your current skills match your career requirements.
              </p>
            </div>
          </div>

          <div className="coverage-summary">
            <div className="coverage-bar">
              <div
                className="coverage-matched"
                style={{ width: `${matchedPercentage}%` }}
              />

              <div
                className="coverage-missing"
                style={{ width: `${missingPercentage}%` }}
              />
            </div>

            <div className="coverage-legend">
              <div>
                <span className="coverage-dot matched-dot"></span>
                <span>Matched skills</span>
                <strong>{matchedPercentage}%</strong>
              </div>

              <div>
                <span className="coverage-dot missing-dot"></span>
                <span>Missing skills</span>
                <strong>{missingPercentage}%</strong>
              </div>
            </div>

            <p className="coverage-insight">
              {missingSkills.length === 0
                ? "Excellent! You have all the required skills tracked for this role."
                : `You have matched ${matchedSkills.length} out of ${totalTrackedSkills} required skills. Focus on learning the remaining ${missingSkills.length} skills.`}
            </p>
          </div>
        </section>

      <div className="readiness-note">
        <strong>How is this score calculated?</strong>
        <p>
          Readiness equals matched required skills divided by
          total required skills, multiplied by 100. Your score
          updates when your skills data changes and the dashboard
          is refreshed.
        </p>
      </div>
    </div>
  );
}

export default CareerReadiness;
